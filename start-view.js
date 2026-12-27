/* Runs before the first paint: someone who is already signed in goes straight to the menu
   instead of seeing the intro page flash while the rest of the scripts load. */
(function () {
  'use strict';
  let signedIn = window.location.hash.includes('access_token=');
  try {
    signedIn = signedIn || Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k));
  } catch { /* storage blocked: show the intro page */ }
  if (signedIn) document.documentElement.classList.add('maybe-signed-in');
})();
