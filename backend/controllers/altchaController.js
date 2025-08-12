const { createVerifier } = require('@altcha/trpc');

// Configuration Altcha - Changez ces valeurs pour la production
const verifier = createVerifier({
  maxNumber: 1000000,
  salt: process.env.ALPCHA_SALT || 'changez-ce-sel-secret',
  hmacKey: process.env.ALPCHA_HMAC_KEY || 'changez-cette-cle-secrete'
});

exports.getChallenge = (req, res) => {
  try {
    const challenge = verifier.createChallenge();
    res.json(challenge);
  } catch (err) {
    console.error('Error creating Altcha challenge:', err);
    res.status(500).json({ error: 'Failed to create challenge' });
  }
};

exports.verifySolution = (req, res) => {
  try {
    const { solution } = req.body;
    if (!solution) {
      return res.status(400).json({ verified: false, error: 'Solution missing' });
    }
    const verified = verifier.verify(solution);
    res.json({ verified });
  } catch (err) {
    console.error('Error verifying Altcha solution:', err);
    res.status(500).json({ verified: false, error: 'Verification failed' });
  }
};