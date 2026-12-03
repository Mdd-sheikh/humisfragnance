import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

const NotFound = () => (
    <div className="page">
        <div className="card empty-state">
            <Compass size={34} />
            <h1 className="page-head__title" style={{ marginTop: "0.5rem" }}>Page not found</h1>
            <p>That page doesn't exist in the admin panel.</p>
            <Link to="/" className="btn btn--primary">Back to dashboard</Link>
        </div>
    </div>
);

export default NotFound;
