import axiosInstance from '@/lib/axiosInstance'

export interface ApplicationFormData {
  firstName: string
  middleName: string
  lastName: string
  phoneNumber: string
  jobId: string
}

export interface Application extends ApplicationFormData {
  id: string
  createdAt: string
}

// Create a new application
export const createApplication = async (
  data: ApplicationFormData
): Promise<Application> => {
  try {
    const response = await axiosInstance.post<Application>(
      '/applications',
      data
    )

    return response.data   // ✅ this is the actual Application
  } catch (error) {
    console.error('Failed to create application:', error)
    throw error
  }
}


// Get all applications
export const getApplications = async (): Promise<Application[]> => {
  try {
    const response = await axiosInstance.get<Application[]>('/applications')
    return response.data
  } catch (error) {
    console.error('Failed to fetch applications:', error)
    throw error
  }
}

// Get a single application by ID
export const getApplicationById = async (applicationId: string): Promise<Application> => {
  try {
    const response = await axiosInstance.get<Application>(`/applications/${applicationId}`)
    return response.data
  } catch (error) {
    console.error(`Failed to fetch application with ID ${applicationId}:`, error)
    throw error
  }
}

// Update an application
export const updateApplication = async (applicationId: string, data: Partial<ApplicationFormData>): Promise<Application> => {
  try {
    const response = await axiosInstance.put<Application>(`/applications/${applicationId}`, data)
    return response.data
  } catch (error) {
    console.error(`Failed to update application with ID ${applicationId}:`, error)
    throw error
  }
}

// Delete an application
export const deleteApplication = async (applicationId: string): Promise<void> => {
  try {
    await axiosInstance.delete(`/applications/${applicationId}`)
  } catch (error) {
    console.error(`Failed to delete application with ID ${applicationId}:`, error)
    throw error
  }
}
