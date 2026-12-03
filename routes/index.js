let express = require('express');
let router = express.Router();
let itemsRouter = require('./items');
let passport = require('passport');
let User = require('../models/user').User;


function loginError(req, res, message) {
  if (res.locals.isApi) return res.status(401).json({ message: message });
  req.flash('loginMessage', message);
  return res.redirect('/login');
}
function registerError(req, res, message) {
  if (res.locals.isApi) return res.status(400).json({ message: message });
  req.flash('registerMessage', message);
  return res.redirect('/register');
}
router.get('/login', function(req, res) {
  if (req.user) return res.redirect('/');
  res.render('layout', {
    title: 'Login',
    page: 'auth/login',
    message: req.flash('loginMessage')[0] || ''
  });
});


router.post('/login', function(req, res, next) {
  let body = req.body || {};
  if (typeof body.username !== 'string' || typeof body.password !== 'string' ||
      body.username.length > 40 || body.password.length > 128) {
    return loginError(req, res, 'Check your username and password.');
  }
  passport.authenticate('local', function(err, user) {
    if (err) return next(err);
    if (!user) return loginError(req, res, 'Check your username and password.');


    req.login(user, function(err) {
      if (err) return next(err);
      if (res.locals.isApi) return res.json({ displayName: user.displayName });
      res.redirect('/');
    });
  })(req, res, next);
});
router.get('/register', function(req, res) {
  if (req.user) return res.redirect('/');
  res.render('layout', {
    title: 'Register',
    page: 'auth/register',
    message: req.flash('registerMessage')[0] || ''
  });
});
router.post('/register', async function(req, res, next) {
  let body = req.body || {};
  if (typeof body.password !== 'string' ||
      body.password.length < 8 || body.password.length > 128) {
    return registerError(req, res, 'Use a password between 8 and 128 characters.');
  }


  try {
    let newUser = new User({
      username: body.username,
      email: body.email,
      displayName: body.displayName
    });


    await User.register(newUser, body.password);
    let message = 'Registration successful. You can now log in.';
    if (res.locals.isApi) return res.status(201).json({ message: message });
    req.flash('loginMessage', message);
    res.redirect('/login');
  }
  catch (err) {
    if (err.name === 'UserExistsError' || err.code === 11000) {
      return registerError(req, res, 'That username is already taken.');
    }
    if (err.name === 'ValidationError' || err.name === 'MissingUsernameError') {
      return registerError(req, res, 'Check your name, username, and email address.');
    }
    next(err);
  }
});
router.post('/logout', function(req, res, next) {
  req.logout(function(err) {
    if (err) return next(err);
    if (res.locals.isApi) return res.json({ displayName: '' });
    res.redirect('/');
  });
});


router.get('/session', function(req, res) {
  res.json({ displayName: res.locals.displayName });
});


router.use(itemsRouter);
module.exports = router;
