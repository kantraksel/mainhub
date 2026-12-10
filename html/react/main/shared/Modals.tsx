import { Paper, Stack } from "@mui/material";
import { type ReactNode } from "react";

export function PaperModal(props: { children: ReactNode, width: number }) {
    const style = {
        borderRadius: '5px',
        width: props.width,
        padding: 4,
    };
    return (
        <Paper elevation={7} sx={style}>
            <Stack useFlexGap spacing={4}>
                {props.children}
            </Stack>
        </Paper>
    );
}

export function PaperBox(props: { children?: ReactNode, header?: ReactNode, width: number | string, height: number | string }) {
    const style = {
        display: 'flex',
        borderRadius: '5px',
        width: props.width,
        height: props.height,
        padding: 0.625,
    };
    return (
        <Paper elevation={7} sx={style}>
            <Stack direction='row' useFlexGap spacing={1} sx={{ flex: '1 1', alignItems: 'center', justifyContent: 'flex-start' }}>
                {props.children}
            </Stack>
        </Paper>
    );
}
