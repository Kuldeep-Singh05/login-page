function BrandName({ showTagline = true }) {
  return (
    <div className="brand-name">
      <p className="login-kicker">NEXORA</p>
      {showTagline ? <p className="brand-tagline">Your Identity. Your Digital</p> : null}
    </div>
  );
}

export default BrandName;
