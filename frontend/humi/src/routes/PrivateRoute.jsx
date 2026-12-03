import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Seo from "../components/seo/Seo";
import {toast} from "react-toastify";

const PrivateRoute = ({ setIsAuthOpen }) => {
    const token = localStorage.getItem("token");

    useEffect(() => {
        if (!token) {
            setIsAuthOpen(true);
            toast.error("Please log in to access this page.", {
                position: "top-center",
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "colored",
            });
        }
    }, [token]);

    if (!token) {
        // logged-out visitors (and crawlers) get no content here, so keep the address out of search results
        return <Seo title="Please log in | Humi's Fragrance" noindex />;
    }

    return (
        <>
            <Seo title="Your account | Humi's Fragrance" noindex />
            <Outlet />
        </>
    );
};

export default PrivateRoute;