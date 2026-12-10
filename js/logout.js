async function logout() {
  sessionStorage.removeItem('currentUserID');
  sessionStorage.removeItem('currentUserName');
  sessionStorage.removeItem('userRole');

  localStorage.removeItem('currentUserID');
  localStorage.removeItem('currentUserName');
  localStorage.removeItem('userRole');

  window.location.href = '../login.html';
}