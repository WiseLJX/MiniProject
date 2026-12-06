const SUPABASE_URL = 'https://oxjzyyknyqtlmjneyvcz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ps9RLEusmLlAxdojEMtRVw_orYykr78';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const profileDetails = document.getElementById('profile-details');

// When the page loads, fetch and display the user's profile information
window.addEventListener('DOMContentLoaded', async () => {

  // from the sessionStorage, get the current user's ID (which was stored during login)
  const userID = sessionStorage.getItem('currentUserID');

  // if there's no userID in sessionStorage, it means the user is not logged in, so redirect them to the login page
  if (!userID) {
    window.location.href = '../modules/login.html';
    return;
  }

  // use the userID to fetch the user's profile information from the USERS table in Supabase
  const { data: userProfile, error } = await supabaseClient
    .from('USERS')
    .select('*')
    .eq('userID', userID)
    .single(); // .single() ensures we get a single object instead of an array

  if (error || !userProfile) {
    console.error('Failed to fetch user profile:', error);
    return;
  }else {
    // if the profile data is successfully fetched, call the profile function to display it
    profile(userProfile);
    editProfile(userProfile);
  }
});

async function profile(data) {
  const parts = (data.fullName || '').split(/\s+/);
  const lastTwoParts = parts.slice(-2).map(word => word[0] || '').join('').toUpperCase();

  profileDetails.innerHTML = `
    <div class="profile-card">
      <h2 class="profile-name">${lastTwoParts}</h2>
      <p class="profile-fullname">${data.fullName}</p>
      <p class="profile-email">${data.email}</p>
      <p class="status">${data.accountStatus} Status</p>
    </div>
  `;
}

async function editProfile(data) {
  profileDetails.innerHTML += `
    <form class="edit-profile-form">
      <h2 class="Edittitle">Edit Profile Information</h2>
      <h2 class="name">Full Name</h2>
      <input class="fullName" type="text" id="edit-fullName" name="fullName" value="${data.fullName}" required>
      <h2 class="phone">Phone Number</h2>
      <input class="edit-phone" type="tel" id="edit-phone" name="phone" value="${data.phoneNo}" required>
      <br />
      <button type="submit" class="save-button">Save Changes</button>
      <h2 class="danger-zone">Danger Zone</h2>
      <button type="button" class="deactivate-button">Deactivate Account</button>
    </form>
  `;
}