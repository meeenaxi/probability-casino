export const LOGO_SRC = `${import.meta.env.BASE_URL}logo.jpeg`

export function Logo({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src={LOGO_SRC}
      alt="SESTECH — School of Emerging Science and Technology"
      width={size}
      height={size}
      className={`rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
