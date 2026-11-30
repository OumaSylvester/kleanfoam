const Footer = () => {
    const go = (to) => (e) => { e?.preventDefault?.(); navigate(to) }
    return (
        <footer className="footer">
            <div className="footer-main">
                <div>
                    <a className="brand footer-brand" href="/" onClick={go('/')}>
                        <span className="brand-mark">K</span><span><b>KLEANFOAM</b><small>GROUP · CLEANING · LAUNDRY · AUTO CARE</small></span>
                    </a>
                    <p>Thoughtful care for the spaces, fabrics and vehicles that matter to you.</p>
                    </div>
                    <div><b>Explore</b><a href="/services" onClick={go('/services')}>Our services</a><a href="/about" onClick={go('/about')}>About us</a><a href="/blog" onClick={go('/blog')}>Journal</a></div><div><b>Get in touch</b>{settings.phone && <a href={`tel:${settings.phone}`}>{settings.phone}</a>}{settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}{settings.address && <span>{settings.address}</span>}{whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp us ↗</a>}</div><div><b>Customer care</b><a href="/book" onClick={go('/book')}>Book a service</a><a href="/request-quote" onClick={go('/request-quote')}>Request a quote</a><a href="/account/login" onClick={go('/account/login')}>Customer account</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Kleanfoam Group. All rights reserved.</span><span>{settings.descriptor}</span></div></footer>
    )
}

export default Footer;