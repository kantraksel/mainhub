import { Button } from "@mui/material";
import type { ReactNode } from "react";
import { Link } from "react-router";

type ButtonColor = 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning' | 'discord';

export default function LinkButton({ to, children, reloadDocument, color, startIcon, loading, onClick } : { children?: ReactNode, to: string, reloadDocument?: boolean, color?: ButtonColor, startIcon?: ReactNode, loading?: boolean, onClick?: () => void }) {
    return (
        <Link to={to} reloadDocument={reloadDocument}>
            <Button variant="contained" color={color} startIcon={startIcon} loading={loading} sx={{ textTransform: 'none' }} onClick={onClick}>
                {children}
            </Button>
        </Link>
    );
}
