import { expect, test, type Page } from '@playwright/test'

async function signIn(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Username').fill('alice')
  await page.getByLabel('Password').fill('alice123')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(
    page.getByRole('heading', { name: 'Explore posts' }),
  ).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/login')
  await page.evaluate(() => window.localStorage.clear())
})

test('protects private routes and supports login and logout', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)

  await signIn(page)
  await page.getByRole('button', { name: 'Log out' }).click()

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})

test('searches posts and navigates to a detail page', async ({ page }) => {
  await signIn(page)
  await page
    .getByRole('searchbox', { name: 'Search posts' })
    .fill('practical Angular topic 17')
  await page.getByRole('button', { name: 'Search', exact: true }).click()

  await page
    .getByRole('link', { name: /Post 17: practical Angular topic 17/ })
    .click()

  await expect(page).toHaveURL(/\/posts\/17$/)
  await expect(
    page.getByRole('heading', { name: 'Post 17: practical Angular topic 17' }),
  ).toBeVisible()
})

test('creates, edits, and deletes an owned comment', async ({ page }) => {
  const initialBody = `E2E comment ${Date.now()}`
  const editedBody = `${initialBody} edited`

  await signIn(page)
  await page.goto('/posts/1')
  await page.getByLabel('Add a comment').fill(initialBody)
  await page.getByRole('button', { name: 'Publish comment' }).click()

  const comment = page
    .locator('article.comment-card')
    .filter({ hasText: initialBody })
  await expect(comment).toBeVisible()
  await comment.getByRole('button', { name: /Edit comment by/ }).click()
  await page.getByLabel('Edit comment').fill(editedBody)
  await page.getByRole('button', { name: 'Save' }).click()

  const editedComment = page
    .locator('article.comment-card')
    .filter({ hasText: editedBody })
  await expect(editedComment).toBeVisible()

  await editedComment.getByRole('button', { name: /Delete comment by/ }).click()
  await editedComment
    .getByRole('button', { name: 'Delete', exact: true })
    .click()
  await expect(editedComment).toHaveCount(0)
})
