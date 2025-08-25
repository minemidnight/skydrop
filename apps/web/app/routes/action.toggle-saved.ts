import { redirect, type ActionFunctionArgs } from 'react-router-dom';

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const dropzoneId = formData.get('dropzoneId') as string;

  if (!dropzoneId) {
    throw new Error('Dropzone ID is required');
  }

  // This would typically integrate with your saved dropzones API
  // For now, just redirect back to the referring page
  const referer = request.headers.get('referer');
  return redirect(referer ?? '/');
}
