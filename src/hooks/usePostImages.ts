import {useEffect, useRef, useState} from 'react';

import {MAX_POST_IMAGES} from 'constants/general';
import {PostImage, PostImageDraft, PostImageUploadProgress} from 'types';
import {isCancellationError} from 'utils/errors';
import {createPostImageDraft, getPostImageDraft, releasePostImageDraft, uploadPostImages} from 'utils/postImages';
import {displayErrorToast} from 'utils/toasts';

const getKeys = (images: PostImageDraft[]): string => images.map(({key}) => key).join();

/**
 * The images of a post form: the ones the post already has and the files picked for it, which are uploaded when the
 * form is submitted.
 */
const usePostImages = (initialImages: PostImage[] = []) => {
  const [failedImageKey, setFailedImageKey] = useState<string | null>(null);
  const [images, setImages] = useState<PostImageDraft[]>(() => initialImages.map(getPostImageDraft));
  const [uploadProgress, setUploadProgress] = useState<PostImageUploadProgress | null>(null);
  const [uploadedImageKeys, setUploadedImageKeys] = useState<string[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const imagesRef = useRef(images);
  const initialKeysRef = useRef(getKeys(images));
  const uploadedImageIdsRef = useRef(new Map<string, number>());

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      // Closing the form while its images are uploading cancels the submission
      abortControllerRef.current?.abort();
      imagesRef.current.forEach(releasePostImageDraft);
    };
  }, []);

  const addImages = (files: File[]) => {
    const imageFiles = files.filter((file) => file.type.startsWith('image/'));
    const availableCount = MAX_POST_IMAGES - images.length;

    if (imageFiles.length > availableCount) {
      displayErrorToast(`A post can have up to ${MAX_POST_IMAGES} images`);
    }

    setImages([...images, ...imageFiles.slice(0, availableCount).map(createPostImageDraft)]);
  };

  /**
   * Moves an image to the position that another image has now, which shifts the images in between by one.
   */
  const moveImage = (key: string, toIndex: number) => {
    setImages((current) => {
      const fromIndex = current.findIndex((image) => image.key === key);
      const index = Math.max(0, Math.min(current.length - 1, toIndex));
      if (fromIndex < 0 || fromIndex === index) return current;

      const reordered = [...current];
      const [moved] = reordered.splice(fromIndex, 1);
      reordered.splice(index, 0, moved);
      return reordered;
    });
  };

  const removeImage = (key: string) => {
    images.filter((image) => image.key === key).forEach(releasePostImageDraft);
    setImages(images.filter((image) => image.key !== key));
    if (key === failedImageKey) setFailedImageKey(null);
  };

  /**
   * Returns the ids of the images in their current order, or null when the form must not be submitted: an upload
   * failed, which has been shown to the user by then, or the form was closed in the meantime.
   */
  const uploadImages = async (): Promise<number[] | null> => {
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    setFailedImageKey(null);

    const handleProgress = (progress: PostImageUploadProgress) => {
      setUploadProgress(progress);
      setUploadedImageKeys(Array.from(uploadedImageIdsRef.current.keys()));
    };

    try {
      const imageIds = await uploadPostImages(
        images,
        uploadedImageIdsRef.current,
        handleProgress,
        abortController.signal,
      );
      return abortController.signal.aborted ? null : imageIds;
    } catch (error: any) {
      if (!isCancellationError(error)) {
        setFailedImageKey(error.imageKey ?? null);
        displayErrorToast(error.message);
      }
      return null;
    } finally {
      setUploadProgress(null);
      setUploadedImageKeys(Array.from(uploadedImageIdsRef.current.keys()));
    }
  };

  return {
    addImages,
    // The image whose upload failed when the form was last submitted
    failedImageKey,
    hasImageChanges: getKeys(images) !== initialKeysRef.current,
    images,
    moveImage,
    removeImage,
    uploadImages,
    // The picked files that have been uploaded already, which a later submission does not upload again
    uploadedImageKeys,
    uploadProgress,
  };
};

export default usePostImages;
