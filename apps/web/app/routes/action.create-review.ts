import { redirect, type ActionFunctionArgs } from 'react-router-dom';

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const dropzoneId = formData.get('dropzoneId') as string;
  const rating = formData.get('rating') as string;

  if (!dropzoneId || !rating) {
    throw new Error('Dropzone ID and rating are required');
  }

  // This would typically integrate with your reviews API
  // For now, just redirect back to the dropzone page
  return redirect(`/dropzone/${dropzoneId}`);
}
