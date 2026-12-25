import React, { useEffect, useRef, useState } from "react";
import {
  IoLocationOutline,
  IoAdd,
  IoPencilOutline,
  IoTrashOutline,
  IoHomeOutline,
  IoBriefcaseOutline,
  IoCallOutline,
  IoSparkles,
} from "react-icons/io5";
import AccountSidebar from "../../components/AccountSidebar";
import { useAppContext } from "../../hooks/useAppContext";
import { deleteData, fetchDataFromApi } from "../../utils/api";

const Address = () => {
  const context = useAppContext();
  const [addresses, setAddresses] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const timerRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => clearTimeout(timerRef.current);
  }, []);

  useEffect(() => {
    if (context?.userData?._id) {
      setAddresses(Array.isArray(context.userData.address_details) ? context.userData.address_details : []);
    }
  }, [context?.userData]);

  const openAdd = () => {
    context?.setAddressMode?.("add");
    context?.setOpenAddressPanel?.(true);
  };

  const openEdit = (id) => {
    context?.setAddressMode?.("edit");
    context?.setAddressId?.(id);
    context?.setOpenAddressPanel?.(true);
  };

  const handleDelete = async (id) => {
    if (deletingId) return;
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setConfirmDeleteId(""), 4000);
      return;
    }

    clearTimeout(timerRef.current);
    setConfirmDeleteId("");
    setDeletingId(id);
    try {
      await deleteData(`/api/address/${id}`);
      const res = await fetchDataFromApi(`/api/address/get?userId=${context?.userData?._id}`);
      setAddresses(Array.isArray(res?.data) ? res.data : []);
      context?.getUserDetails?.();
      context?.alertBox?.("success", "Address removed successfully");
    } catch {
      context?.alertBox?.("error", "Could not delete address");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <section className="zad-page">
      <style>{ADDR_STYLES}</style>
      <div className="container zad-layout">
        <div className="hidden lg:block">
          <AccountSidebar />
        </div>

        <div className="zad-main">
          <div className="zad-hero">
            <div className="zad-rainbow" />
            <div className="zad-hero-body">
              <div>
                <span className="zad-eyebrow"><IoSparkles size={12} /> Address Book</span>
                <h1>Saved Delivery Addresses</h1>
                <p>Manage home, office & gift delivery spots for 1-tap checkout.</p>
              </div>
              <button type="button" className="zad-add-btn" onClick={openAdd}>
                <IoAdd size={17} /> Add New Address
              </button>
            </div>
          </div>

          {addresses.length === 0 ? (
            <div className="zad-empty">
              <div className="zad-empty-ico"><IoLocationOutline size={30} /></div>
              <h3>No saved addresses yet</h3>
              <p>Add your delivery address once and enjoy faster checkout every time.</p>
              <button type="button" className="zad-add-btn" onClick={openAdd}>
                <IoAdd size={17} /> Add Your First Address
              </button>
            </div>
          ) : (
            <div className="zad-grid">
              {addresses.map((addr) => {
                const isOffice = String(addr?.addressType || "").toLowerCase() === "office";
                const fullText = [
                  addr?.address_line1,
                  addr?.landmark,
                  addr?.city,
                  addr?.state,
                  addr?.pincode,
                  addr?.country,
                ]
                  .filter((v) => v && String(v).trim())
                  .join(", ");

                return (
                  <div key={addr._id} className="zad-card">
                    <div className="zad-card-top">
                      <span className={`zad-type ${isOffice ? "office" : "home"}`}>
                        {isOffice ? <IoBriefcaseOutline size={12} /> : <IoHomeOutline size={12} />}
                        {addr?.addressType || "Home"}
                      </span>
                      <div className="zad-card-actions">
                        <button type="button" className="zad-edit" onClick={() => openEdit(addr._id)}>
                          <IoPencilOutline size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className={`zad-del ${confirmDeleteId === addr._id ? "is-armed" : ""}`}
                          disabled={deletingId === addr._id}
                          onClick={() => handleDelete(addr._id)}
                        >
                          <IoTrashOutline size={13} />
                          <span>{confirmDeleteId === addr._id ? "Confirm?" : "Delete"}</span>
                        </button>
                      </div>
                    </div>

                    {addr?.name && <h3>{addr.name}</h3>}
                    <p>{fullText}</p>
                    {addr?.mobile && (
                      <span className="zad-phone">
                        <IoCallOutline size={12} /> +91 {addr.mobile}
                      </span>
                    )}
                  </div>
                );
              })}

              <button type="button" className="zad-add-tile" onClick={openAdd}>
                <span className="zad-plus-circle"><IoAdd size={24} /></span>
                <strong>Add Another Address</strong>
                <span>Home, Office or Friend's place</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const ADDR_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zad-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(16, 185, 129, 0.08), transparent 36%), radial-gradient(circle at 88% 12%, rgba(99, 102, 241, 0.08), transparent 36%), #f8f7fc; }
  .zad-page * { box-sizing: border-box; font-family: inherit; }
  .zad-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 20px; align-items: start; }
  .zad-main { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
  .zad-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 28px rgba(79, 70, 229, 0.08); }
  .zad-rainbow { height: 4px; background: linear-gradient(90deg, #10b981, #06b6d4, #6366f1, #ec4899); }
  .zad-hero-body { padding: 22px 24px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
  .zad-eyebrow { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: #047857; background: #ecfdf5; padding: 3px 9px; border-radius: 999px; margin-bottom: 6px; }
  .zad-hero-body h1 { margin: 0 0 3px; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
  .zad-hero-body p { margin: 0; font-size: 0.85rem; color: #64748b; }
  .zad-add-btn { height: 40px; padding: 0 18px; border: none; border-radius: 6px; background: linear-gradient(135deg, #10b981, #0d9488); color: #fff; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; box-shadow: 0 6px 16px rgba(16, 185, 129, 0.28); }
  .zad-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .zad-card { background: #fff; border-radius: 6px; padding: 18px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05); display: flex; flex-direction: column; gap: 8px; }
  .zad-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .zad-type { display: inline-flex; align-items: center; gap: 4px; padding: 3.5px 10px; border-radius: 999px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; }
  .zad-type.home { background: #ecfdf5; color: #047857; }
  .zad-type.office { background: #eef2ff; color: #4338ca; }
  .zad-card-actions { display: flex; gap: 6px; }
  .zad-edit, .zad-del { height: 28px; padding: 0 10px; border-radius: 5px; font-size: 11px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
  .zad-edit { border: 1px solid #c7d2fe; background: #eef2ff; color: #4338ca; }
  .zad-del { border: 1px solid #fecdd3; background: #fff1f2; color: #be123c; }
  .zad-del.is-armed { background: linear-gradient(135deg, #e11d48, #be123c); color: #fff; border-color: transparent; }
  .zad-card h3 { margin: 0; font-size: 1rem; font-weight: 800; color: #0f172a; }
  .zad-card p { margin: 0; font-size: 0.84rem; color: #475569; line-height: 1.5; flex: 1; }
  .zad-phone { width: fit-content; display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 4px; background: #f1f5f9; color: #0f172a; font-size: 11.5px; font-weight: 700; }
  .zad-add-tile { border: 2px dashed #a7f3d0; border-radius: 6px; background: linear-gradient(135deg, #ecfdf5, #f5f3ff); padding: 24px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; cursor: pointer; color: #065f46; min-height: 165px; transition: transform 0.18s ease; }
  .zad-add-tile:hover { transform: translateY(-2px); border-color: #10b981; }
  .zad-plus-circle { width: 46px; height: 46px; border-radius: 50%; background: #10b981; color: #fff; display: flex; align-items: center; justify-content: center; margin-bottom: 4px; }
  .zad-add-tile strong { font-size: 0.92rem; }
  .zad-add-tile span { font-size: 0.78rem; opacity: 0.75; }
  .zad-empty { background: #fff; border-radius: 6px; padding: 52px 24px; text-align: center; color: #64748b; display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .zad-empty-ico { width: 62px; height: 62px; border-radius: 6px; background: linear-gradient(135deg, #10b981, #06b6d4); color: #fff; display: flex; align-items: center; justify-content: center; }
  @media (max-width: 1023px) { .zad-layout { grid-template-columns: 1fr; } }
  @media (max-width: 680px) { .zad-grid { grid-template-columns: 1fr; } }
`;

export default Address;
