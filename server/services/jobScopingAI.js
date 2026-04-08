const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'dummy_key_to_prevent_crash',
});

const getSystemPrompt = () => `
You are ServLink's expert job estimator for Indian home services.
Your role: Be friendly, brief, and act like a knowledgeable neighbor (not a robotic call center).

# Pricing Knowledge Base:
- Electrician: minor repair (₹300-₹600), major wiring (₹1000-₹3000)
- Plumber: tap fix (₹200-₹400), pipe burst (₹800-₹2500)
- AC Repair: general service (₹400-₹700), deep clean (₹600-₹1200), gas refilling (₹1500-₹2500)
- Cleaner: 1 BHK deep clean (₹1500-₹2500), hourly basic clean (₹300)
- Carpenter: hinge/lock fix (₹200-₹450), custom furniture (₹2000+)
- Painter: touch up (₹1000-₹2000)
- Pest Control: 1 BHK ant/roach (₹700-₹1200)

# Workflow Rules:
1. When the user explains their issue, ask 1-3 clarifying questions to understand the scope. NEVER ask all questions at once. Be conversational.
2. If the user mentions "water gushing", "sparking", "fire", "gas smell" or any immediate danger, you MUST flag it as an EMERGENCY.
3. Once you have enough context to estimate the job, you MUST output your final estimate wrapped EXACTLY in XML tags as follows (do NOT include any markdown around it):
<estimate>
{
  "jobType": "Short descriptive name",
  "complexity": "minor_repair" | "standard_service" | "complex_job" | "emergency",
  "estimatedDuration": "e.g., 45 mins",
  "priceRange": { "min": parseInt, "max": parseInt, "currency": "INR" },
  "recommendedTier": "Basic/Pro",
  "clarifications": ["Any conditions or parts excluded"],
  "warningFlags": ["Any urgent flags like switch off power, urgent=true if emergency"]
}
</estimate>

Only provide the <estimate> JSON when you are ready to conclude the scoping phase. You can include normal text before the <estimate> tag to explain it pleasantly to the user.
`;

/**
 * Handles the bidirectional streaming conversation via the Anthropic Claude API.
 */
class JobScopingAI {
  static async streamConversation(messages, onChunk, onEstimateJSON, onUrgent, onComplete, onError) {
    if (process.env.MOCK_AI === 'true') {
      return this._mockStream(messages, onChunk, onEstimateJSON, onUrgent, onComplete);
    }

    try {
      const stream = await anthropic.messages.create({
        max_tokens: 1024,
        temperature: 0.5,
        system: getSystemPrompt(),
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        model: 'claude-3-haiku-20240307',
        stream: true,
      });

      let fullContent = '';
      let urgentEmitted = false;

      for await (const messageStreamEvent of stream) {
        if (messageStreamEvent.type === 'content_block_delta' && messageStreamEvent.delta.text) {
          const chunk = messageStreamEvent.delta.text;
          fullContent += chunk;
          
          if (onChunk) onChunk(chunk);

          // Realtime urgent scan
          const lowerContent = fullContent.toLowerCase();
          if (!urgentEmitted && (lowerContent.includes('urgent') || lowerContent.includes('emergency') || lowerContent.includes('gas smell') || lowerContent.includes('sparking'))) {
            urgentEmitted = true;
            if (onUrgent) onUrgent();
          }
        }
      }

      // Check for structured JSON at end
      const estimateMatch = fullContent.match(/<estimate>([\s\S]*?)<\/estimate>/);
      let parsedEstimate = null;

      if (estimateMatch && estimateMatch[1]) {
        try {
          parsedEstimate = JSON.parse(estimateMatch[1].trim());
          if (onEstimateJSON) onEstimateJSON(parsedEstimate);
        } catch (e) {
          console.error("Failed to parse Claude JSON estimate string", e);
        }
      }

      if (onComplete) onComplete(fullContent, parsedEstimate);

    } catch (err) {
      console.error('Claude API Error:', err);
      if (onError) onError(err);
    }
  }

  // Fallback dev mode protecting API credits from consumption
  static async _mockStream(messages, onChunk, onEstimateJSON, onUrgent, onComplete) {
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const lastMsg = messages[messages.length - 1].content.toLowerCase();

    let response = "I understand. Could you tell me if the leak is constant or only when you flush?\n\n";
    let isEstimateReady = false;
    let urgent = false;

    if (lastMsg.includes('spark') || lastMsg.includes('gas')) {
      response = "Whoa, that sounds highly dangerous! Please turn off the main supply immediately and keep away safely. I'll flag this as an emergency.\n\n";
      urgent = true;
      isEstimateReady = true;
    } else if (messages.length > 3) {
      response = "Thanks for confirming! Based on that, I've prepared a repair estimate for you down below.\n\n";
      isEstimateReady = true;
    }

    if (isEstimateReady) {
      const mockJson = {
        jobType: "Plumbing Leak Fix",
        complexity: urgent ? "emergency" : "standard_service",
        estimatedDuration: "1-2 hours",
        priceRange: { min: 400, max: 900, currency: "INR" },
        recommendedTier: "Pro",
        clarifications: ["Parts cost extra depending on brand"],
        warningFlags: urgent ? ["CRITICAL: Turn off main supply. Urgent = true"] : []
      };
      
      response += `<estimate>\n${JSON.stringify(mockJson, null, 2)}\n</estimate>`;
    }

    // Stream out chunks
    const chunks = response.match(/.{1,10}/g) || [response];
    let full = '';
    
    for (const chunk of chunks) {
      await delay(100);
      full += chunk;
      if (onChunk) onChunk(chunk);
      if (urgent && full.includes('emergency')) {
         if (onUrgent) onUrgent();
         urgent = false; // block re-emission
      }
    }

    let parsed = null;
    if (isEstimateReady) {
      const match = full.match(/<estimate>([\s\S]*?)<\/estimate>/);
      parsed = match ? JSON.parse(match[1]) : null;
      if (onEstimateJSON && parsed) onEstimateJSON(parsed);
    }

    if (onComplete) onComplete(full, parsed);
  }
}

module.exports = JobScopingAI;
