const Provider = require('../models/Provider');
const CredentialVault = require('../models/CredentialVault');

const CATEGORY_CRITICALS = {
  electrician: ['wireman_license'],
  plumber: ['trade_certificate'],
  cleaner: ['police_verification'],
};

/**
 * Re-evaluates and updates the provider badge state based on their vault documents.
 * Called whenever a credential verification status changes.
 */
const updateProviderBadge = async (providerId) => {
  const provider = await Provider.findById(providerId).populate('services');
  if (!provider) return;

  // Find critical requirement based on provider's primary service category
  // Assuming the first service's category defines the critical requirement
  let criticalRequired = [];
  if (provider.services && provider.services.length > 0) {
    const primaryCategory = provider.services[0].category.toLowerCase();
    if (CATEGORY_CRITICALS[primaryCategory]) {
      criticalRequired = CATEGORY_CRITICALS[primaryCategory];
    }
  }

  // Fetch provider credentials
  const credentials = await CredentialVault.find({ providerId });

  // Filter lists
  const verifiedList = credentials.filter((c) => c.verificationStatus === 'verified');
  const expiredList = credentials.filter((c) => c.verificationStatus === 'expired');

  // Badge logic
  let badgeLevel = 'basic';
  let isVerified = false;
  
  if (criticalRequired.length > 0) {
    const hasAllVerifiedCriticals = criticalRequired.every((crit) =>
      verifiedList.some((c) => c.credentialType === crit)
    );
    const hasAnyExpiredCritical = criticalRequired.some((crit) =>
      expiredList.some((c) => c.credentialType === crit)
    );

    if (hasAllVerifiedCriticals && !hasAnyExpiredCritical) {
      badgeLevel = 'pro';
      isVerified = true;
    } else if (verifiedList.length > 0 && !hasAnyExpiredCritical) {
      // Has some verified docs, but missing criticals
      badgeLevel = 'verified';
      isVerified = true; // Optionally still consider them basic verified
    } else if (verifiedList.length > 0) {
      badgeLevel = 'verified';
      isVerified = false; // missing or expired critical puts them offline basically
    }
  } else {
    // No specific criticals for their category, fall back to basic count
    if (verifiedList.length >= 2) {
      badgeLevel = 'pro';
      isVerified = true;
    } else if (verifiedList.length === 1) {
      badgeLevel = 'verified';
      isVerified = true;
    }
  }

  // Update provider
  provider.badgeLevel = badgeLevel;
  provider.isVerified = isVerified;
  await provider.save();

  return provider;
};

module.exports = {
  updateProviderBadge,
};
