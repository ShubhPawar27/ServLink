const cron = require('node-cron');
const CredentialVault = require('../models/CredentialVault');
const { updateProviderBadge } = require('./badgeEngine');

const initializeCronJobs = (app) => {
  // Run every night at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('Running daily credential expiration job...');
    const io = app.get('io');
    const now = new Date();

    try {
      // Find credentials that are pending or verified and have an expiry date
      const activeCredentials = await CredentialVault.find({
        verificationStatus: { $in: ['pending', 'verified'] },
        expiryDate: { $ne: null }
      });

      const updatedProviderIds = new Set();

      for (const cred of activeCredentials) {
        const diffTime = cred.expiryDate.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays <= 0) {
          // Expired
          cred.verificationStatus = 'expired';
          await cred.save();
          updatedProviderIds.add(cred.providerId.toString());

          if (io) {
            io.to(`provider_${cred.providerId}`).emit('credential:expired', {
              credentialId: cred._id,
              type: cred.credentialType,
              message: `Your ${cred.credentialType} has expired. Please upload a new one.`
            });
          }
        } else if ([30, 7, 1].includes(diffDays)) {
          // Alert expiring soon
          if (io) {
            io.to(`provider_${cred.providerId}`).emit('credential:expiring', {
              credentialId: cred._id,
              type: cred.credentialType,
              daysLeft: diffDays,
              message: `Your ${cred.credentialType} will expire in ${diffDays} days.`
            });
          }
        }
      }

      // Re-evaluate badge for providers with expired credentials
      for (const providerId of updatedProviderIds) {
        await updateProviderBadge(providerId);
      }

      console.log(`Cron job complete. Updated ${updatedProviderIds.size} providers.`);
    } catch (error) {
      console.error('Error running credential cron job:', error);
    }
  });
};

module.exports = {
  initializeCronJobs
};
