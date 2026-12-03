const Contact = require('../models/Contact.model');

const submitContact = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    const contact = await Contact.create({
      name,
      email,
      subject,
      message,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return res.status(201).json({
      success: true,
      message: "Message received. I'll get back to you soon.",
      id: contact._id,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { submitContact };
