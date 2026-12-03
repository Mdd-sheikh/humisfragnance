// The blog update / delete endpoints are protected by the backend's JWT `Auth` middleware.
// If a token is stored (localStorage "adminToken") it is sent along; otherwise requests go out
// without one and the backend answers 401, which the pages surface through `describeError`.
export const authHeaders = () => {
    try {
        const token = localStorage.getItem("adminToken");
        return token ? { Authorization: `Bearer ${token}` } : {};
    } catch {
        return {};
    }
};

export const describeError = (err, fallback = "Something went wrong. Try again.") => {
    if (err?.response?.status === 401) {
        return "The server rejected this change: the admin panel isn't signed in (401).";
    }
    return err?.response?.data?.message || err?.message || fallback;
};
