import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalTheme from './GlobalTheme';
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import RootErrorBoundary from './RootErrorBoundary';
import ServerError from './ServerError';

declare module "react-router" {
    interface Future {
        v8_middleware: true;
    }
}

const router = createBrowserRouter([
    {
        index: true,
        lazy: () => import('./index/Index'),
        ErrorBoundary: RootErrorBoundary,
        middleware: [redirectMiddleware],
    },
    {
        path: '/personal',
        lazy: () => import('./personal/Personal'),
        ErrorBoundary: RootErrorBoundary,
        middleware: [redirectMiddleware],
    },
    {
        path: '/dashboard/:tab?',
        lazy: () => import('./dashboard/Dashboard'),
        ErrorBoundary: RootErrorBoundary,
        middleware: [redirectMiddleware],
    },
]);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
        <ThemeProvider theme={GlobalTheme}>
            <CssBaseline />
            <ServerError>
                <RouterProvider router={router} />
            </ServerError>
        </ThemeProvider>
    </React.StrictMode>
)

function redirectMiddleware({ url }: { url: URL }) {
    const to = url.searchParams.get('redirect_to');
    if (to !== null) {
        sessionStorage.setItem('redirect_to', to);
    } else {
        const to = sessionStorage.getItem('redirect_to');
        if (to !== null) {
            sessionStorage.removeItem('redirect_to');
            window.location.assign(to);
        }
    }
}
