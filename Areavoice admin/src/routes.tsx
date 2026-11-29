import { createBrowserRouter } from "react-router";
import { Login } from "./pages/auth/Login";
import { ForgotPassword } from "./pages/auth/ForgotPassword";
import { Layout } from "./components/layout/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Complaints } from "./pages/Complaints";
import { ComplaintDetail } from "./pages/ComplaintDetail";
import { Departments } from "./pages/Departments";
import { DepartmentDetail } from "./pages/DepartmentDetail";
import { Workers } from "./pages/Workers";
import { WorkerDetail } from "./pages/WorkerDetail";
import { Analytics } from "./pages/Analytics";
import { Settings } from "./pages/Settings";
import { Notifications } from "./pages/Notifications";
import { MapView } from "./pages/MapView";
import { NotFound } from "./pages/NotFound";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { RouteErrorBoundary } from "./components/common/ErrorBoundary";

export const router = createBrowserRouter([
  {
    path: "/login",
    Component: Login,
    ErrorBoundary: RouteErrorBoundary,
  },
  {
    path: "/forgot-password",
    Component: ForgotPassword,
    ErrorBoundary: RouteErrorBoundary,
  },
  {
    element: <ProtectedRoute />,
    ErrorBoundary: RouteErrorBoundary,
    children: [
      {
        element: <Layout />,
        ErrorBoundary: RouteErrorBoundary,
        children: [
          {
            path: "/",
            Component: Dashboard,
          },
          {
            path: "/complaints",
            Component: Complaints,
          },
          {
            path: "/complaints/:id",
            Component: ComplaintDetail,
          },
          {
            path: "/departments",
            Component: Departments,
          },
          {
            path: "/departments/:id",
            Component: DepartmentDetail,
          },
          {
            path: "/workers",
            Component: Workers,
          },
          {
            path: "/workers/:id",
            Component: WorkerDetail,
          },
          {
            path: "/analytics",
            Component: Analytics,
          },
          {
            path: "/settings",
            Component: Settings,
          },
          {
            path: "/notifications",
            Component: Notifications,
          },
          {
            path: "/map",
            Component: MapView,
          },
        ],
      },
    ],
  },
  {
    path: "*",
    Component: NotFound,
    ErrorBoundary: RouteErrorBoundary,
  },
]);
