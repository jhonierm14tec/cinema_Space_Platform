import { BrowserRouter, Routes, Route } from "react-router";
import LandingPage from "../pages/LandingPage.tsx";
import HomePage from "../pages/HomePage.tsx";
import AboutPage from "../pages/AboutPage.tsx";
import SignUP from "../pages/Sign-up.tsx";
import RecoverPassword from "../pages/RecoverPasswordPage.tsx";
import ResetPasswordPage from "../pages/ResetPasswordPage.tsx";
import Catalog from "../pages/Catalog.tsx";
import LayoutCrunchyEISC from "../layout/LayoutCrunchyEISC";
import LoginPage from "../pages/LoginPage.tsx";
import { ViewMovie } from "../components/ViewMovie.tsx";
import { UserProfile } from "../pages/ProfilePage.tsx";
import FavoritesPage from "../pages/FavoritesPage.tsx";
import { Ratings } from "../pages/Ratings.tsx";

/**
 * Top-level route configuration for the CrunchyEISC app.
 *
 * @component
 * @returns {JSX.Element} Router with all application routes inside a shared layout.
 * @remarks
 * - Uses `BrowserRouter` for clean URLs (history API).
 * - Wraps pages with `LayoutCrunchyEISC` to provide global UI (Navbar/Footer).
 */
const RoutesCrunchyEISC = () => {
  return (
    <BrowserRouter>
      <LayoutCrunchyEISC>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/sign-up" element={<SignUP />} />
          <Route path="/recover-password" element={<RecoverPassword />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/about-us" element={<AboutPage />} />
          <Route path="/sign-in" element={<LoginPage />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/view-movie/:id" element={< ViewMovie />} />
          <Route path="/favorites" element={<FavoritesPage /> }/>
          <Route path="/ratings" element={<Ratings /> } />
        </Routes>
      </LayoutCrunchyEISC>
    </BrowserRouter>
  );
};

export default RoutesCrunchyEISC;