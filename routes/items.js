let express = require('express');
let mongoose = require('mongoose');
let Item = require('../models/item');
let router = express.Router();


function requireAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  if (res.locals.isApi) return res.status(401).json({ message: 'Log in to manage reports.' });
  res.redirect('/login');
}
function reportData(body = {}) {
  return {
    name: body.name,
    type: body.type,
    location: body.location,
    date: body.date,
    description: body.description
  };
}


function reportForView(item, user) {
  let report = reportData(item);
  report._id = item.id;
  report.canEdit = Boolean(user);
  return report;
}


function notFound(res) {
  let message = 'Report not found.';
  if (res.locals.isApi) return res.status(404).json({ message: message });
  res.status(404).render('layout', { title: 'Report not found', page: 'error', message: message });
}


function validationError(err, req, res, next, page) {
  if (err.name !== 'ValidationError') return next(err);
  let message = 'Check the report fields and try again.';
  if (res.locals.isApi) return res.status(400).json({ message: message });
  req.flash('itemMessage', message);
  res.redirect(page);
}
router.get(['/', '/items'], async function(req, res, next) {
  try {
    let reports = await Item.find().sort({ createdAt: -1 });
    let items = reports.map(item => reportForView(item, req.user));
    if (res.locals.isApi) return res.json(items);
    res.render('layout', {
      title: 'Home', page: 'index', items: items, message: req.flash('itemMessage')[0] || ''
    });
  }
  catch (err) {
    next(err);
  }
});


router.post('/report', requireAuth, async function(req, res, next) {
  try {
    let item = new Item(reportData(req.body));
    await item.save();
    if (res.locals.isApi) return res.status(201).json(reportForView(item, req.user));
    res.redirect('/#items');
  }
  catch (err) {
    validationError(err, req, res, next, '/#report');
  }
});


router.get('/items/:id/edit', requireAuth, async function(req, res, next) {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return notFound(res);
    let item = await Item.findById(req.params.id);
    if (!item) return notFound(res);
    if (res.locals.isApi) return res.json(reportForView(item, req.user));
    res.render('layout', {
      title: 'Edit Report', page: 'items/edit', item: item, message: req.flash('itemMessage')[0] || ''
    });
  }
  catch (err) {
    next(err);
  }
});


router.post('/items/:id/edit', requireAuth, async function(req, res, next) {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return notFound(res);
    let item = await Item.findById(req.params.id);
    if (!item) return notFound(res);
    item.set(reportData(req.body));
    await item.save();
    if (res.locals.isApi) return res.json(reportForView(item, req.user));
    res.redirect('/#items');
  }
  catch (err) {
    validationError(err, req, res, next, '/items/' + req.params.id + '/edit');
  }
});
router.post('/items/:id/delete', requireAuth, async function(req, res, next) {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return notFound(res);
    let result = await Item.deleteOne({ _id: req.params.id });
    if (result.deletedCount === 0) return notFound(res);
    if (res.locals.isApi) return res.json({ message: 'Report deleted.' });
    res.redirect('/#items');
  }
  catch (err) {
    next(err);
  }
});


module.exports = router;
