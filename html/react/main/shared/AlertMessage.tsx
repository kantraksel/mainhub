import { Alert, Stack } from "@mui/material";

export default function AlertMessage({ value }: { value: string | null }) {
    if (value === null) {
        return <></>;
    }
    
    const style = {
        position: 'absolute',
        marginTop: -7,
    };
    return (
        <Stack sx={{ alignItems: 'center' }}>
            <Alert severity="error" variant="filled" sx={style}>
                {value}
            </Alert>
        </Stack>
    );
}
