/*
 * ============================================================================
 *  SIGN-IN PAGE BACKGROUNDS: put your own pictures here
 * ============================================================================
 *
 *  The sign-in page has two backgrounds. You can give each one your own image.
 *  If you don't, or the file can't be found, the page shows the drawn art
 *  that comes with the site, so nothing ever looks broken.
 *
 *  HOW TO ADD YOUR IMAGE (no code needed for the simple way)
 *
 *    1. Save your picture into this folder:
 *
 *           frontend/public/images/backgrounds/
 *
 *    2. Name it exactly as listed below (lower case, with the dash):
 *
 *           create-account.jpg  ->  "Create account" page
 *                                   (what first-time visitors see; today's art
 *                                    is the dancer at sunset)
 *
 *           log-in.jpg          ->  "Log in" page, "Forgot password" page,
 *                                   and the Admin / Manufacturer staff login
 *                                   (today's art is Nataraja in the ring of fire)
 *
 *    3. Save, refresh the page, and your picture appears.
 *
 *  Using .png or .webp, or a different file name? Change the `image` line
 *  below to match, e.g.  image: "/images/backgrounds/my-photo.png"
 *  The path always starts with /images/ (the "public" folder is left out).
 *
 *  To go back to the drawn art, delete the file (or set  image: null ).
 *
 *  TIPS FOR A PICTURE THAT LOOKS GOOD
 *    - Landscape works best, at least 1600 px wide. Keep it under ~500 KB
 *      (squoosh.app or tinypng.com shrink files without visible loss).
 *    - The form covers the LEFT side of the screen, so put the subject
 *      (dancer, saree, statue...) in the middle or on the right of the photo.
 *    - Dark or warm pictures blend best: the edges fade into the page's black.
 *    - Use only pictures you took yourself or have the right to use.
 *
 *  OPTIONAL FINE-TUNING
 *    x    where the middle of the picture sits across a computer screen
 *         ("50%" = centre, "66%" = towards the right). Default "62%".
 *    xSm  the same on phones. Default "50%".
 * ============================================================================
 */

const authBackgrounds = {
  // "Create account" page
  createAccount: {
    image: "/images/backgrounds/create-account.jpg",
    x: "62%",
    xSm: "50%",
  },

  // "Log in", "Forgot password", and the staff (Admin / Manufacturer) login
  logIn: {
    image: "/images/backgrounds/log-in.jpg",
    x: "62%",
    xSm: "50%",
  },
};

export default authBackgrounds;
