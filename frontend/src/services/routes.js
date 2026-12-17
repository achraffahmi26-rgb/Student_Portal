export const homeForRole = (role) =>
  role === 'admin'
    ? '/admin-dashboard'
    : role === 'professor'
      ? '/professor-dashboard'
      : '/dashboard';
