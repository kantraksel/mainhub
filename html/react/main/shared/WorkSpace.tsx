import { Stack } from "@mui/material";
import { type ReactNode } from "react";

export default function WorkSpace(props: { children: ReactNode }) {
    const style = {
        position: 'fixed',
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    };
    return <Stack sx={style}>{props.children}</Stack>;
}
