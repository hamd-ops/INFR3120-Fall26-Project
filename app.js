require('dotenv').config();

let express = require('express');
let path = require('path');
let bodyParser = require('body-parser');
let mongoose = require('mongoose');
let session = require('express-session');
let { MongoStore } = require('connect-mongo');
let flash = require('connect-flash');
let passport = require('passport');
let User = require('./models/user').User;
let indexRouter = require('./routes/index');
let app = express();

if (!process.env.MONGODB_URI || !process.env.SESSION_SECRET) {
  throw new Error('Set MONGODB_URI and SESSION_SECRET before starting the app.');
}
let database = mongoose.connect(process.env.MONGODB_URI).then(function() {
  return User.init();
});
app.databaseReady = database;

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));
app.use(function(req, res, next) {
  res.locals.isApi = req.path === '/api' || req.path.startsWith('/api/');
  res.locals.displayName = '';
  next();
});
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.json());

app.locals.site = { name: 'Ontario Tech Lost and Found' };
let production = process.env.NODE_ENV === 'production';
if (production) {
  app.set('trust proxy', 1);
}
app.use(session({
  secret: process.env.SESSION_SECRET,
  saveUninitialized: false,
  resave: false,
  store: MongoStore.create({
    clientPromise: database.then(function() {
      return mongoose.connection.getClient();
    })
  }),
  cookie: { httpOnly: true, sameSite: 'lax', secure: production }
}));
app.use(flash());

passport.use(User.createStrategy());
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());
app.use(passport.initialize());
app.use(passport.session());

let port = process.env.PORT || 3000;
let origins = production ? [process.env.BACKEND_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL]
  .filter(Boolean).map(function(url) { return new URL(url).origin; }) : [
  'http://localhost:' + port, 'http://127.0.0.1:' + port, 'http://localhost:4200'
];
if (process.env.FRONTEND_URL) {
  origins.push(new URL(process.env.FRONTEND_URL).origin);
}
app.use(function(req, res, next) {
  let origin = req.get('origin');
  if (req.method === 'POST' && origin && !origins.includes(origin)) {
    let message = 'This submission must come from the Lost and Found site.';
    if (res.locals.isApi) return res.status(403).json({ message: message });
    return res.status(403).send(message);
  }
  res.locals.displayName = req.user ? req.user.displayName : '';
  res.set('Cache-Control', 'no-store');
  next();
});

app.use('/api', indexRouter);
app.use('/', indexRouter);
app.use(function(req, res) {
  let message = 'The page could not be found.';
  if (res.locals.isApi) return res.status(404).json({ message: message });
  res.status(404).render('layout', { title: 'Page not found', page: 'error', message: message });
});
app.use(function(err, req, res, next) {
  if (res.headersSent) return next(err);
  let status = err.status === 400 ? 400 : 500;
  let message = status === 400 ? 'The request could not be read.' : 'Something went wrong. Please try again.';
  console.error(err.name);
  if (res.locals.isApi) return res.status(status).json({ message: message });
  res.status(status).render('layout', { title: 'Error', page: 'error', message: message });
});
module.exports = app;