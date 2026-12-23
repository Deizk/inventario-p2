function flashLocals(req, res, next) {
  res.locals.flash = {
    success: req.flash('success'),
    error: req.flash('error')
  };
  res.locals.query = req.query || {};
  next();
}

module.exports = flashLocals;
