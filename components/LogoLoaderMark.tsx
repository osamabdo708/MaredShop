export default function LogoLoaderMark({
  logoUrl,
  storeName,
}: {
  logoUrl: string | null;
  storeName: string;
}) {
  return (
    <div className="page-loader__mark">
      <span className="page-loader__glow" aria-hidden />
      <span className="page-loader__ring page-loader__ring--outer" aria-hidden />
      <span className="page-loader__ring" aria-hidden />
      {logoUrl ? (
        // Direct URL so the logo is not waiting on the image optimizer
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="page-loader__logo" />
      ) : (
        <span className="page-loader__fallback">{storeName.slice(0, 1)}</span>
      )}
    </div>
  );
}
