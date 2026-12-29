import { createBrowserRouter, Link, Navigate } from 'react-router';
import { Message } from '../components/message';
import { AdminEventsPage } from '../features/admin/admin-events-page';
import { LoginPage } from '../features/auth/login-page';
import { AdminCategoriesPage } from '../features/categories/admin-categories-page';
import { AdminPreviewPage, EventPage } from '../features/events/event-page';
import { EventsPage } from '../features/events/events-page';
import { MyEventsPage } from '../features/events/my-events-page';
import { NewEventPage } from '../features/events/new-event-page';
import { AdminLayout, RequireAdmin, RequireLogin, UserLayout } from './layouts';

const NotFoundPage = () => (
  <Message
    heading="h1"
    title="This page does not exist"
    action={
      <Link to="/" className="font-semibold underline underline-offset-4">
        Go to events
      </Link>
    }
  />
);

export const router = createBrowserRouter([
  { path: '/login', Component: LoginPage },
  {
    Component: RequireLogin,
    children: [
      {
        Component: UserLayout,
        children: [
          { path: '/', Component: EventsPage },
          { path: '/mine', Component: MyEventsPage },
          { path: '/events/new', Component: NewEventPage },
          { path: '/events/:id', Component: EventPage },
          {
            Component: RequireAdmin,
            children: [{ path: '/admin/events/:id', Component: AdminPreviewPage }],
          },
          { path: '*', Component: NotFoundPage },
        ],
      },
      {
        path: '/admin',
        Component: RequireAdmin,
        children: [
          {
            Component: AdminLayout,
            children: [
              { index: true, element: <Navigate to="/admin/events" replace /> },
              { path: 'events', Component: AdminEventsPage },
              { path: 'categories', Component: AdminCategoriesPage },
            ],
          },
        ],
      },
    ],
  },
]);
