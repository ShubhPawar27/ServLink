const { v4: uuidv4 } = require('uuid');
const JobScopingSession = require('../models/JobScopingSession');
const JobScopingAI = require('../services/jobScopingAI');
const { incrementAiSessionUsage } = require('../middleware/aiRateLimit');
const { getIo } = require('../services/socket.service');

// @desc    Start a new scoping session
// @route   POST /api/job-scope/start
exports.startSession = async (req, res) => {
  const { category } = req.body;
  if (!category) {
    return res.status(400).json({ success: false, message: 'Category is required' });
  }

  const sessionId = uuidv4();

  // Create session
  const session = await JobScopingSession.create({
    userId: req.user._id,
    category,
    sessionId,
    messages: [
      {
        role: 'assistant',
        content: `Hi there! I'm your neighborhood AI assistant. I can help estimate the scope and cost for your ${category} issue. Could you briefly describe what needs to be fixed?`
      }
    ]
  });

  await incrementAiSessionUsage(req.user._id);

  res.status(201).json({
    success: true,
    data: {
      sessionId: session.sessionId,
      initialMessage: session.messages[0],
    }
  });
};

// @desc    Send user message and stream back Claude response
// @route   POST /api/job-scope/:sessionId/message
exports.streamMessage = async (req, res) => {
  const { sessionId } = req.params;
  const { content } = req.body;

  if (!content) {
    return res.status(400).json({ success: false, message: 'Content is required' });
  }

  const session = await JobScopingSession.findOne({ sessionId, userId: req.user._id });
  if (!session) {
    return res.status(404).json({ success: false, message: 'Session not found' });
  }

  if (session.messages.length > 20) { // Limit roughly 10 user messages
    return res.status(400).json({ success: false, message: 'Session conversation limit reached.'});
  }

  session.messages.push({ role: 'user', content });
  await session.save();

  // Setup Server-Sent Events headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); // Establish stream immediately

  // Grab Socket.IO instance for real-time notification
  const io = getIo();
  const room = `user:${req.user._id}`;
  
  // Emit typing start
  io.to(room).emit('job-scope:typing', { sessionId, isTyping: true });

  const past10Messages = session.messages.slice(-10);

  AnthropicStreamCallbacks = {
    onChunk: (text) => {
      // Send raw chunk over SSE
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    },
    onUrgent: () => {
      io.to(room).emit('job-scope:urgent', { sessionId, urgent: true });
    },
    onEstimateJSON: async (parsedJSON) => {
      // Emit to frontend to pop the card
      io.to(room).emit('job-scope:estimate-ready', { sessionId, estimate: parsedJSON });
      session.finalEstimate = parsedJSON;
    },
    onComplete: async (fullText, parsedJSON) => {
      io.to(room).emit('job-scope:typing', { sessionId, isTyping: false });
      
      // Save full response
      session.messages.push({ role: 'assistant', content: fullText });
      await session.save();

      res.write(`data: [DONE]\n\n`);
      res.end();
    },
    onError: (err) => {
      io.to(room).emit('job-scope:typing', { sessionId, isTyping: false });
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    }
  };

  await JobScopingAI.streamConversation(
    past10Messages, 
    AnthropicStreamCallbacks.onChunk,
    AnthropicStreamCallbacks.onEstimateJSON,
    AnthropicStreamCallbacks.onUrgent,
    AnthropicStreamCallbacks.onComplete,
    AnthropicStreamCallbacks.onError
  );

  // We do not send a standard JSON res since res.end() handles closing the SSE pipeline.
};

// @desc    Confirm estimate and update session state
// @route   POST /api/job-scope/:sessionId/confirm
exports.confirmEstimate = async (req, res) => {
  const session = await JobScopingSession.findOneAndUpdate(
    { sessionId: req.params.sessionId, userId: req.user._id },
    { convertedToBooking: true },
    { new: true }
  );

  if (!session) {
     return res.status(404).json({ success: false, message: 'Session not found' });
  }

  res.status(200).json({ success: true, data: session });
};

// @desc    Get session history
// @route   GET /api/job-scope/:sessionId
exports.getSession = async (req, res) => {
  const session = await JobScopingSession.findOne({ 
     sessionId: req.params.sessionId, 
     userId: req.user._id 
  });

  if (!session) {
     return res.status(404).json({ success: false, message: 'Session not found' });
  }

  res.status(200).json({ success: true, data: session });
};
