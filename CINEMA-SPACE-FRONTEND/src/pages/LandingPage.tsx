import { useNavigate } from "react-router";

/**
 * LandingPage Component
 *
 * Displays the main landing section of the Cinema Space application.
 */
export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const handleNavigateHome = (): void => {
    navigate("/home");
  };

  const handleGuide = (): void => {
    // Open external Drive link in a new tab safely
    const url = "https://drive.google.com/file/d/1BjcIdARCBlUkpD_7rrHTzVk3ssvy6z9i/view?usp=sharing";
    // use window.open to navigate to external URLs (do not use react-router navigate for external links)
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      className="relative w-full h-screen overflow-hidden pb-16"
      role="banner"
      aria-label="Landing page de Cinema Space"
    >
      {/* Background image */}
      <img
        src="/image-landing.jpg"
        alt="Fondo con temática de películas y anime"
        className="absolute top-0 left-0 w-full h-full object-cover brightness-75"
      />

      {/* Overlay text layer */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full text-center text-white px-6">
        <h1 className="text-3xl md:text-5xl font-bold mb-6">
          Únete a <span className="text-red-500">Cinema Space</span> y descubre miles de películas
        </h1>
        <div className="flex gap-8">
          <button
            type="button"
            onClick={handleNavigateHome}
            aria-label="Comenzar en Cinema Space"
            title="Comenzar"
            className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-8 rounded-lg shadow-lg transition-all duration-300 cursor-pointer"
          >
            Comenzar
          </button>
          <button
            onClick={handleGuide}
            aria-label="Manual de usuario de Cinema Space"
            title="Manual de usuario"
            className="bg-gray-800 hover:bg-gray-700 text-white font-semibold py-3 px-8 rounded-lg shadow-lg transition-all duration-300 cursor-pointer">
            Manual de usuario
          </button>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
