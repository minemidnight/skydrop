import { type LoaderFunction } from 'react-router-dom';

// This loader function acts as a server-side health check endpoint.
// It's lightweight and confirms the React Router server is running and responsive.
export const loader: LoaderFunction = () => {
  return Response.json({ status: 'ok', timestamp: new Date().toISOString() });
};

// This route does not render a component.
export default function HealthCheckPage() {
  return null;
}
