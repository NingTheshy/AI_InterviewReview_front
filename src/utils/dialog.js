import { ElMessageBox } from 'element-plus'

// Message boxes are mounted outside the page shell and need their own theme.
export function confirmDialog(message, title, options = {}) {
  return ElMessageBox.confirm(message, title, {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    ...options,
    customClass: ['editorial-overlay', 'app-confirmation', options.customClass].filter(Boolean).join(' ')
  })
}
