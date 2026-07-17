import { ref } from 'vue'
import { getErrorMessage } from '../../../../shared/lib/http'
import { loadPostDetail } from '../../application/loadPostDetail'
import type { PostDetail } from '../../domain/post'

type LoadPostDetail = (postId: string) => Promise<PostDetail | null>

export function usePostDetail(loadPost: LoadPostDetail = loadPostDetail) {
  const post = ref<PostDetail | null>(null)
  const isLoading = ref(true)
  const errorMessage = ref('')
  let requestId = 0

  async function load(postId: string): Promise<boolean> {
    const currentRequestId = ++requestId
    post.value = null
    errorMessage.value = ''
    isLoading.value = true

    try {
      const loadedPost = await loadPost(postId)

      if (currentRequestId !== requestId) {
        return false
      }

      post.value = loadedPost
      return true
    }
    catch (error) {
      if (currentRequestId !== requestId) {
        return false
      }

      errorMessage.value = getErrorMessage(error)
      return false
    }
    finally {
      if (currentRequestId === requestId) {
        isLoading.value = false
      }
    }
  }

  return {
    post,
    isLoading,
    errorMessage,
    load,
  }
}
