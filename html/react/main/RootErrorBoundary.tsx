import { isRouteErrorResponse, useRouteError } from "react-router";
import ErrorPage from "./ErrorPage";

export default function RootErrorBoundary() {
    const error = useRouteError();
    if (isRouteErrorResponse(error)) {
        console.error(`Server error: ${error.status} ${error.statusText}`);
        return <ErrorPage error={error} />;
    } else {
        console.error(error);
    }
    return <ErrorPage />;
}
