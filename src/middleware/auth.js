function homeForRole(role) {
  return role === 'cajero' ? '/mantenimiento' : '/productos';
}

function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  res.locals.currentUser = req.session.user;
  return next();
}

function redirectIfAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return res.redirect(homeForRole(req.session.user.role));
  }
  return next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.redirect('/login');
    }
    res.locals.currentUser = req.session.user;
    if (!roles.includes(req.session.user.role)) {
      return res.redirect(homeForRole(req.session.user.role));
    }
    return next();
  };
}

module.exports = { homeForRole, requireAuth, redirectIfAuthenticated, requireRole };
