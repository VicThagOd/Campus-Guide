import { ArrowLeft01Icon } from "hugeicons-react";
import { useNavigate } from "react-router-dom";

interface BackButtonProps {
  to?: string;
  onClick?: () => void;
  label?: string;
  className?: string;
}

export function BackButton({
  to,
  onClick,
  label = "Back",
  className = "",
}: BackButtonProps) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (to) {
      navigate(to);
    } else {
      navigate(-1);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-[#BFC3C6] bg-white px-4 py-1.5 text-sm font-semibold text-[#2F4EA2] hover:border-[#2F4EA2] hover:bg-[#F7F8FA] transition-colors duration-150 cursor-pointer shrink-0 ${className}`}
    >
      <ArrowLeft01Icon size={14} />
      <span>{label}</span>
    </button>
  );
}
