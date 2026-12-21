<script setup>
import { confirmDialog } from '@/utils/dialog'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import { createPaginationState } from '@/utils/pagination'
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getUserList, updateUserStatus, updateUserRole } from '@/api/admin'

const loading = ref(false)
const tableData = ref([])
const pagination = reactive(createPaginationState())
const searchKeyword = ref('')
const searchStatus = ref('')

async function fetchList() {
  loading.value = true
  try {
    const params = { page: pagination.page, size: pagination.size }
    if (searchKeyword.value) params.keyword = searchKeyword.value
    if (searchStatus.value !== '') params.status = searchStatus.value
    const res = await getUserList(params)
    tableData.value = res.data.records
    pagination.total = res.data.total
  } catch (error) {
    // 错误已在拦截器中处理
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchList()
}

function handleReset() {
  searchKeyword.value = ''
  searchStatus.value = ''
  pagination.page = 1
  fetchList()
}

function handlePageChange(page) {
  pagination.page = page
  fetchList()
}

function handleSizeChange(size) {
  pagination.size = size
  pagination.page = 1
  fetchList()
}

async function handleToggleStatus(row) {
  const newStatus = row.status === 1 ? 0 : 1
  const action = newStatus === 0 ? '禁用' : '启用'
  try {
    await confirmDialog(`确定要${action}用户「${row.username}」吗？`, '确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning', customClass: 'admin-overlay'
    })
    await updateUserStatus(row.id, { status: newStatus })
    ElMessage.success(`已${action}`)
    fetchList()
  } catch (error) {
    if (error !== 'cancel') {
      // 错误已在拦截器中处理
    }
  }
}

async function handleChangeRole(row) {
  const hasAdminRole = (row.roles || []).includes('admin')
  const nextRoles = hasAdminRole ? ['user'] : ['user', 'admin']
  const roleLabel = hasAdminRole ? '普通用户' : '管理员（同时保留普通用户角色）'
  try {
    await confirmDialog(`确定将「${row.username}」的角色修改为${roleLabel}吗？`, '确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning', customClass: 'admin-overlay'
    })
    await updateUserRole(row.id, { roles: nextRoles })
    ElMessage.success('角色修改成功')
    fetchList()
  } catch (error) {
    if (error !== 'cancel') {
      // 错误已在拦截器中处理
    }
  }
}

function formatTime(time) {
  if (!time) return '--'
  const d = new Date(time)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}`
}

onMounted(() => {
  fetchList()
})
</script>

<template>
  <div class="admin-users">
    <AdminPageHeader title="用户管理" eyebrow="账号与权限" description="管理账号状态与角色，让每一份访问权限清晰可查。" :count="pagination.total" />
    <el-card class="pagination-card">

      <el-form inline class="search-form">
        <el-form-item>
          <el-input v-model="searchKeyword" placeholder="搜索用户名/邮箱/昵称" clearable @keyup.enter="handleSearch" />
        </el-form-item>
        <el-form-item>
          <el-select popper-class="admin-overlay" v-model="searchStatus" placeholder="状态筛选" clearable @change="handleSearch" style="width: 120px;">
            <el-option label="全部" value="" />
            <el-option label="正常" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleSearch">搜索</el-button>
          <el-button icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column label="序号" width="76" align="center" header-align="center">
          <template #default="{ $index }">{{ (pagination.page - 1) * pagination.size + $index + 1 }}</template>
        </el-table-column>
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="email" label="邮箱" min-width="180" show-overflow-tooltip />
        <el-table-column prop="nickname" label="昵称" width="120">
          <template #default="{ row }">{{ row.nickname || '--' }}</template>
        </el-table-column>
        <el-table-column label="角色" width="100">
          <template #default="{ row }">
            <el-tag
              v-for="role in (row.roles || [])"
              :key="role"
              :type="role === 'admin' ? 'danger' : 'info'"
              size="small"
              style="margin-right: 4px"
            >
              {{ role === 'admin' ? '管理员' : role === 'user' ? '普通用户' : role }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="loginCount" label="登录次数" width="90" align="center" />
        <el-table-column label="最后登录" width="160">
          <template #default="{ row }">{{ formatTime(row.lastLoginAt) }}</template>
        </el-table-column>
        <el-table-column label="注册时间" width="160">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button
              v-permission="'user:status:update'"
              :type="row.status === 1 ? 'danger' : 'success'"
              link size="small"
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 1 ? '禁用' : '启用' }}
            </el-button>
            <el-button v-permission="'user:role:assign'" type="primary" link size="small" @click="handleChangeRole(row)">
              {{ (row.roles || []).includes('admin') ? '移除管理员' : '设为管理员' }}
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无用户数据" />
        </template>
      </el-table>

      <div class="pagination-wrapper">
        <BasePagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.size"
          :total="pagination.total"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
          :disabled="loading"
        />
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.admin-users { min-height: 100%; display: flex; }
.pagination-card { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: visible; }
.pagination-card :deep(.el-card__body) { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.search-form {
  margin-bottom: 16px;
}

</style>
