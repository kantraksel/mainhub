import type { ReactNode } from "react";
import { getMetaObject } from "./shared/MetaDOM";
import ErrorPage from "./ErrorPage";

export default function ServerError({ children }: { children: ReactNode }) {
    const response = getMetaObject('serverResponse');
    if (!response) {
        return <>{children}</>;
    } else {
        return <ErrorPage error={response as { status: number, statusText: string, data: undefined }} />
    }
}
