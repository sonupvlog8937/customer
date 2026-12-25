import React, { useEffect, useMemo, useState } from "react";
import {
  IoMailOutline,
  IoCallOutline,
  IoLocationOutline,
  IoLogoWhatsapp,
  IoCopyOutline,
  IoCheckmark,
  IoTimeOutline,
  IoSendOutline,
  IoLogoInstagram,
  IoLogoFacebook,
  IoLogoYoutube,
  IoLogoLinkedin,
  IoChatbubblesOutline,
} from "react-icons/io5";
import { FaXTwitter } from "react-icons/fa6";
import { useAppContext } from "../../hooks/useAppContext";

const CONTACT_INFO = {
  email: "sonupvlog8937@gmail.com",
  phone: "+91 8969737537",
  whatsapp: "918969737537",
  address: "Paibigha, Makhdumpur, Jehanabad, Bihar 804424, India",
  hours: "Mon – Sat: 9:00 AM – 6:00 PM IST",
};

const SOCIAL_LINKS = [
  { label: "Instagram", url: "https://www.instagram.com/zeedaddy15?utm_source=qr&igsh=MXFvZnRyemk2bXJxNA==", icon: <IoLogoInstagram size={20} />, bg: "linear-gradient(135deg, #f953c6, #b91d73)" },
  { label: "Facebook", url: "https://www.facebook.com/share/18omUEzwUR/", icon: <IoLogoFacebook size={20} />, bg: "linear-gradient(135deg, #2193b0, #1565c0)" },
  { label: "YouTube", url: "https://www.youtube.com/@zeedaddy", icon: <IoLogoYoutube size={20} />, bg: "linear-gradient(135deg, #ff416c, #c0392b)" },
  { label: "X", url: "https://x.com/zeedaddy15", icon: <FaXTwitter size={17} />, bg: "linear-gradient(135deg, #000000, #334155)" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/zee-daddy-046732392?utm_source=share_via&utm_content=profile&utm_medium=member_android", icon: <IoLogoLinkedin size={20} />, bg: "linear-gradient(135deg, #0077b5, #004c7f)" },
  { label: "WA Channel", url: "https://whatsapp.com/channel/0029Vb8db7hIXnlpJPX3hf43", icon: <IoLogoWhatsapp size={20} />, bg: "linear-gradient(135deg, #25d366, #128c7e)" },
];

const TOPICS = ["Order Issue", "Return / Refund", "Payment Help", "Seller Support", "Other"];

const isSupportOpenIST = () => {
  try {
    const now = new Date();
    const istStr = now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
    const ist = new Date(istStr);
    const day = ist.getDay(); // 0 = Sun
    const hr = ist.getHours();
    return day >= 1 && day <= 6 && hr >= 9 && hr < 18;
  } catch {
    return true;
  }
};

const Contact = () => {
  const context = useAppContext();
  const [copiedKey, setCopiedKey] = useState("");
  const [topic, setTopic] = useState("Order Issue");
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");

  const isOpen = useMemo(() => isSupportOpenIST(), []);
  const ticketRef = useMemo(() => `ZD-${String(Date.now()).slice(-6)}`, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const copyValue = async (key, val, label) => {
    try {
      await navigator.clipboard?.writeText(val);
      setCopiedKey(key);
      context?.alertBox?.("success", `${label} copied!`);
      setTimeout(() => setCopiedKey(""), 2000);
    } catch {
      context?.alertBox?.("error", "Could not copy");
    }
  };

  const composeText = () =>
    [
      `Hi ZeeDaddy Support (${ticketRef})`,
      `Topic: ${topic}`,
      orderId.trim() ? `Order ID: ${orderId.trim()}` : "",
      message.trim() ? `Message: ${message.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

  const sendWhatsApp = () => {
    if (!message.trim()) {
      context?.alertBox?.("error", "Please write a short message first");
      return;
    }
    window.open(
      `https://wa.me/${CONTACT_INFO.whatsapp}?text=${encodeURIComponent(composeText())}`,
      "_blank",
    );
  };

  const sendEmail = () => {
    if (!message.trim()) {
      context?.alertBox?.("error", "Please write a short message first");
      return;
    }
    const subject = encodeURIComponent(`[${ticketRef}] ${topic} — ZeeDaddy Support`);
    const body = encodeURIComponent(composeText());
    window.location.href = `mailto:${CONTACT_INFO.email}?subject=${subject}&body=${body}`;
  };

  return (
    <section className="zct-page">
      <style>{CONTACT_STYLES}</style>
      <div className="zct-container">
        <div className="zct-hero">
          <div className="zct-rainbow" />
          <div className="zct-hero-body">
            <div>
              <span className={`zct-status ${isOpen ? "open" : "closed"}`}>
                <span className="zct-dot" />
                {isOpen ? "Support Team Online Now" : "Leave a Message — Replies at 9 AM IST"}
              </span>
              <h1>Contact ZeeDaddy Support</h1>
              <p>Fast, friendly assistance for orders, refunds, payments, and seller queries.</p>
            </div>
            <div className="zct-hours-pill">
              <IoTimeOutline size={15} /> {CONTACT_INFO.hours}
            </div>
          </div>
        </div>

        {/* 4 Direct Contact Cards */}
        <div className="zct-cards">
          {[
            { key: "phone", label: "Call Us", value: CONTACT_INFO.phone, icon: <IoCallOutline size={22} />, bg: "#eef2ff", color: "#4338ca", href: `tel:${CONTACT_INFO.phone}` },
            { key: "wa", label: "WhatsApp Chat", value: CONTACT_INFO.phone, icon: <IoLogoWhatsapp size={22} />, bg: "#ecfdf5", color: "#047857", href: `https://wa.me/${CONTACT_INFO.whatsapp}` },
            { key: "email", label: "Email Support", value: CONTACT_INFO.email, icon: <IoMailOutline size={22} />, bg: "#fdf2f8", color: "#be185d", href: `mailto:${CONTACT_INFO.email}` },
            { key: "addr", label: "Office Address", value: CONTACT_INFO.address, icon: <IoLocationOutline size={22} />, bg: "#fff7ed", color: "#c2410c", href: null },
          ].map((c) => (
            <div key={c.key} className="zct-card" style={{ "--cb": c.bg, "--cc": c.color }}>
              <div className="zct-card-top">
                <span className="zct-cico">{c.icon}</span>
                <button
                  type="button"
                  className="zct-copy"
                  onClick={() => copyValue(c.key, c.value, c.label)}
                  title={`Copy ${c.label}`}
                >
                  {copiedKey === c.key ? <IoCheckmark size={14} /> : <IoCopyOutline size={14} />}
                </button>
              </div>
              <h3>{c.label}</h3>
              <p>{c.value}</p>
              {c.href && (
                <a href={c.href} target={c.key === "wa" ? "_blank" : undefined} rel="noreferrer" className="zct-action-link">
                  Connect Now →
                </a>
              )}
            </div>
          ))}
        </div>

        {/* Interactive Quick Support Composer */}
        <div className="zct-composer">
          <div className="zct-comp-head">
            <span className="zct-hico"><IoChatbubblesOutline size={20} /></span>
            <div>
              <h2>Send a Quick Support Message</h2>
              <p>Ticket Ref: <strong>{ticketRef}</strong> — launches instantly in WhatsApp or Email</p>
            </div>
          </div>

          <div className="zct-topics">
            {TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                className={`zct-topic ${topic === t ? "active" : ""}`}
                onClick={() => setTopic(t)}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="zct-form">
            <input
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Optional Order ID (e.g. ZD-A1B2C3D4)"
              className="zct-input"
            />
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe how we can help you..."
              className="zct-input"
            />
            <div className="zct-send-row">
              <button type="button" className="zct-btn-wa" onClick={sendWhatsApp}>
                <IoLogoWhatsapp size={17} /> Send via WhatsApp
              </button>
              <button type="button" className="zct-btn-mail" onClick={sendEmail}>
                <IoSendOutline size={15} /> Send via Email
              </button>
            </div>
          </div>
        </div>

        {/* Social Links */}
        <div className="zct-socials-card">
          <h3>Follow ZeeDaddy on Social</h3>
          <div className="zct-socials">
            {SOCIAL_LINKS.map((s) => (
              <a
                key={s.label}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="zct-soc"
              >
                <span className="zct-soc-ico" style={{ background: s.bg }}>{s.icon}</span>
                <span>{s.label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

const CONTACT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zct-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(16, 185, 129, 0.08), transparent 36%), radial-gradient(circle at 88% 14%, rgba(99, 102, 241, 0.09), transparent 36%), #f8f7fc; }
  .zct-page * { box-sizing: border-box; font-family: inherit; }
  .zct-container { max-width: 1120px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 20px; }
  .zct-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 30px rgba(79, 70, 229, 0.08); }
  .zct-rainbow { height: 4px; background: linear-gradient(90deg, #10b981, #06b6d4, #6366f1, #ec4899, #f97316); }
  .zct-hero-body { padding: 26px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .zct-status { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 999px; font-size: 11px; font-weight: 800; margin-bottom: 10px; }
  .zct-status.open { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .zct-status.closed { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
  .zct-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
  .zct-hero-body h1 { margin: 0 0 6px; font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; color: #0f172a; }
  .zct-hero-body p { margin: 0; font-size: 0.92rem; color: #64748b; }
  .zct-hours-pill { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 6px; background: #f5f3ff; color: #5b21b6; font-size: 12px; font-weight: 700; border: 1px solid #ddd6fe; }
  .zct-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
  .zct-card { background: #fff; border-radius: 6px; padding: 18px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05); display: flex; flex-direction: column; gap: 6px; }
  .zct-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
  .zct-cico { width: 42px; height: 42px; border-radius: 6px; background: var(--cb); color: var(--cc); display: flex; align-items: center; justify-content: center; }
  .zct-copy { width: 30px; height: 30px; border-radius: 5px; border: 1px solid #e2e8f0; background: #f8fafc; color: #475569; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zct-card h3 { margin: 0; font-size: 0.95rem; font-weight: 800; color: #0f172a; }
  .zct-card p { margin: 0; font-size: 0.8rem; color: #64748b; line-height: 1.45; word-break: break-word; flex: 1; }
  .zct-action-link { font-size: 12px; font-weight: 800; color: var(--cc); text-decoration: none; margin-top: 4px; }
  .zct-composer { background: #fff; border-radius: 6px; padding: 24px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05); }
  .zct-comp-head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
  .zct-hico { width: 40px; height: 40px; border-radius: 6px; background: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; display: flex; align-items: center; justify-content: center; }
  .zct-comp-head h2 { margin: 0; font-size: 1.1rem; font-weight: 800; color: #0f172a; }
  .zct-comp-head p { margin: 2px 0 0; font-size: 12px; color: #64748b; }
  .zct-topics { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 14px; }
  .zct-topic { padding: 6px 13px; border-radius: 999px; border: 1.5px solid #e2e8f0; background: #f8fafc; color: #334155; font-size: 12px; font-weight: 700; cursor: pointer; }
  .zct-topic.active { background: linear-gradient(135deg, #6366f1, #ec4899); border-color: transparent; color: #fff; }
  .zct-form { display: flex; flex-direction: column; gap: 12px; }
  .zct-input { width: 100%; padding: 11px 13px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #f8fafc; font-size: 13px; color: #0f172a; outline: none; }
  .zct-input:focus { border-color: #6366f1; background: #fff; }
  .zct-send-row { display: flex; flex-wrap: wrap; gap: 10px; }
  .zct-btn-wa, .zct-btn-mail { height: 42px; padding: 0 20px; border: none; border-radius: 6px; color: #fff; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
  .zct-btn-wa { background: linear-gradient(135deg, #10b981, #059669); }
  .zct-btn-mail { background: linear-gradient(135deg, #4f46e5, #7c3aed); }
  .zct-socials-card { background: #fff; border-radius: 6px; padding: 20px; border: 1px solid rgba(15, 23, 42, 0.06); text-align: center; }
  .zct-socials-card h3 { margin: 0 0 14px; font-size: 1rem; font-weight: 800; color: #0f172a; }
  .zct-socials { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
  .zct-soc { display: flex; flex-direction: column; align-items: center; gap: 6px; text-decoration: none; color: #334155; font-size: 11.5px; font-weight: 700; }
  .zct-soc-ico { width: 46px; height: 46px; border-radius: 6px; color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(15, 23, 42, 0.14); transition: transform 0.18s ease; }
  .zct-soc:hover .zct-soc-ico { transform: translateY(-3px) scale(1.06); }
  @media (max-width: 900px) { .zct-cards { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 520px) { .zct-cards { grid-template-columns: 1fr; } }
`;

export default Contact;
