import {useEffect, useRef, useState} from 'react';

import {createPostImage} from 'api/postImages';
import {createRoomImage} from 'api/rooms';
import {MAX_POST_IMAGES} from 'constants/general';
import {PostImage, PostImageDraft, PostImageUploadProgress} from 'types';
import {isCancellationError} from 'utils/errors';
import {createPostImageDraft, getPostImageDraft, releasePostImageDraft, uploadPostImages} from 'utils/postImages';
import {displayErrorToast} from 'utils/toasts';

const getKeys = (images: PostImageDraft[]): string => images.map(({key}) => key).join();

interface Options {
  // What the images are for, the way its limit is put to the user
  noun?: string;
  // The chat room the images are uploaded to. Without one they are the images of a post.
  roomId?: number;
}

/**
 * The images of a post form: the ones the post already has and the files picked for it, which are uploaded when the
 * form is submitted. A message of a chat room takes its images the same way.
 */
const usePostImages = (initialImages: PostImage[] = [], {noun = 'post', roomId}: Options = {}) => {
  const [failedImageKey, setFailedImageKey] = useState<string | null>(null);
  const [images, setImages] = useState<PostImageDraft[]>(() => initialImages.map(getPostImageDraft));
  const [uploadProgress, setUploadProgress] = useState<PostImageUploadProgress | null>(null);
  const [uploadedImageKeys, setUploadedImageKeys] = useState<string[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const imagesRef = useRef(images);
  const initialKeysRef = useRef(getKeys(images));
  const uploadedForRef = useRef(roomId);
  const uploadedImageIdsRef = useRef(new Map<string, number>());
  const uploadedImagesRef = useRef(new Map<number, PostImage>());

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
      displayErrorToast(`A ${noun} can have up to ${MAX_POST_IMAGES} images`);
    }

    setImages([...images, ...imageFiles.slice(0, availableCount).map(createPostImageDraft)]);
  };

  // Starts over once what was written has been sent, in a form that stays open for the next message
  const clearImages = () => {
    images.forEach(releasePostImageDraft);
    setImages([]);
    setFailedImageKey(null);
    setUploadedImageKeys([]);
    uploadedImageIdsRef.current.clear();
  };

  // An image this form uploaded, as the API returned it
  const getUploadedImage = (id: number): PostImage | undefined => uploadedImagesRef.current.get(id);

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

    // An image that was uploaded for one place cannot be sent to another
    if (uploadedForRef.current !== roomId) {
      uploadedImageIdsRef.current.clear();
      uploadedForRef.current = roomId;
    }

    const handleProgress = (progress: PostImageUploadProgress) => {
      setUploadProgress(progress);
      setUploadedImageKeys(Array.from(uploadedImageIdsRef.current.keys()));
    };

    const upload = async (file: File, signal?: AbortSignal) => {
      const image = await (roomId === undefined
        ? createPostImage(file, signal)
        : createRoomImage(roomId, file, signal));
      uploadedImagesRef.current.set(image.id, image);
      return image;
    };

    try {
      const imageIds = await uploadPostImages(
        images,
        uploadedImageIdsRef.current,
        handleProgress,
        abortController.signal,
        upload,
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
    clearImages,
    // The image whose upload failed when the form was last submitted
    failedImageKey,
    getUploadedImage,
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
