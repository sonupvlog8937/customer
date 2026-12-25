import { Button } from '@mui/material';
import Badge from "@mui/material/Badge";
import React, { useEffect, useRef, useState } from 'react';
import { IoHomeOutline } from "react-icons/io5";
import { LuHeart } from "react-icons/lu";
import { BsBagCheck } from "react-icons/bs";
import { MdOutlineShoppingCart, MdOutlineFilterAlt } from "react-icons/md";
import { FiUser } from "react-icons/fi";
import { NavLink, useLocation } from "react-router-dom";
import { useAppContext } from "../../../hooks/useAppContext";

const SCROLL_DELTA = 6;
const TOP_SAFE_ZONE = 60;

const getScrollY = () => {
    if (typeof window === "undefined") return 0;
    return Math.max(
        window.scrollY || 0,
        document.documentElement?.scrollTop || 0,
        document.body?.scrollTop || 0,
    );
};

const MobileNav = () => {
    const context = useAppContext();
    const location = useLocation();
    const [isNavVisible, setIsNavVisible] = useState(true);
    const lastScrollY = useRef(getScrollY());

    const isFilterPage = false;

    useEffect(() => {
        context?.setisFilterBtnShow(isFilterPage);
    }, [context, isFilterPage]);

    useEffect(() => {
        setIsNavVisible(true);
        lastScrollY.current = getScrollY();
    }, [location.pathname]);

    useEffect(() => {
        const handleScroll = () => {
            const currentY = getScrollY();
            const diff = currentY - lastScrollY.current;

            if (currentY <= TOP_SAFE_ZONE) {
                setIsNavVisible(true);
                lastScrollY.current = currentY;
                return;
            }

            if (diff >= SCROLL_DELTA) {
                setIsNavVisible(false);
                lastScrollY.current = currentY;
            } else if (diff <= -SCROLL_DELTA) {
                setIsNavVisible(true);
                lastScrollY.current = currentY;
            }
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        document.body.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", handleScroll);
            document.body.removeEventListener("scroll", handleScroll);
        };
    }, []);

    const openFilters = () => {
        context?.setOpenFilter(true);
        context?.setOpenSearchPanel(false);
    };

    const shouldKeepNavVisible = isFilterPage || isNavVisible;

    const navLinkClass = ({ isActive }) =>
        `flex flex-col items-center justify-center flex-1 py-1.5 gap-0.5 text-gray-700 active:scale-95 transition-colors no-underline${isActive ? " active" : ""}`;

    const handleTabClick = () => {
        context?.setOpenSearchPanel?.(false);
    };

    return (
        <>
            {isFilterPage && (
                <div
                    className={`lg:hidden fixed left-1/2 -translate-x-1/2 z-[121] transition-all duration-300 ease-out ${isNavVisible ? "bottom-[72px] opacity-100" : "bottom-[48px] opacity-0 pointer-events-none"}`}
                >
                    <Button
                        onClick={openFilters}
                        className="!bg-black !text-white !capitalize !font-semibold !rounded-full !px-5 !py-2 !shadow-lg hover:!bg-neutral-800"
                    >
                        <span className="flex items-center gap-2 text-[13px]">
                            <MdOutlineFilterAlt size={16} />
                            Filter
                        </span>
                    </Button>
                </div>
            )}

            <nav
                aria-label="Mobile navigation"
                className="mobileNav bg-white px-2 py-1 w-full flex items-center justify-between fixed bottom-0 left-0 right-0 z-[120] border-t border-gray-200 shadow-[0_-4px_16px_rgba(15,23,42,0.08)]"
                style={{
                    transform: shouldKeepNavVisible ? "translate3d(0, 0, 0)" : "translate3d(0, 120%, 0)",
                    opacity: shouldKeepNavVisible ? 1 : 0,
                    pointerEvents: shouldKeepNavVisible ? "auto" : "none",
                    transition: "transform 280ms cubic-bezier(0.22, 0.61, 0.36, 1), opacity 220ms ease",
                    willChange: "transform, opacity",
                }}
            >
                <NavLink to="/" end className={navLinkClass} onClick={handleTabClick}>
                    <IoHomeOutline size={19} />
                    <span className="text-[11px] font-medium leading-tight">Home</span>
                </NavLink>

                <NavLink to="/cart" end className={navLinkClass} onClick={handleTabClick}>
                    <Badge badgeContent={context?.cartData?.length || 0} color="secondary">
                        <MdOutlineShoppingCart size={19} />
                    </Badge>
                    <span className="text-[11px] font-medium leading-tight">Cart</span>
                </NavLink>

                <NavLink to="/my-list" end className={navLinkClass} onClick={handleTabClick}>
                    <LuHeart size={19} />
                    <span className="text-[11px] font-medium leading-tight">Wishlist</span>
                </NavLink>

                <NavLink to="/my-orders" end className={navLinkClass} onClick={handleTabClick}>
                    <BsBagCheck size={19} />
                    <span className="text-[11px] font-medium leading-tight">Orders</span>
                </NavLink>

                <NavLink to="/my-account" end className={navLinkClass} onClick={handleTabClick}>
                    <FiUser size={19} />
                    <span className="text-[11px] font-medium leading-tight">Account</span>
                </NavLink>
            </nav>
        </>
    );
};

export default MobileNav;
