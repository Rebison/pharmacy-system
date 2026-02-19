"use client";

import { useState, useEffect } from "react";
import {
  FiSettings,
  FiUser,
  FiLock,
  FiBell,
  FiMail,
  FiGlobe,
  FiShield,
  FiSave,
  FiCheck,
  FiUsers,
  FiPlus,
  FiTrash2,
  FiPackage,
  FiRefreshCw,
  FiSearch,
  FiChevronDown,
  FiEdit2,
} from "react-icons/fi";

const DEFAULT_API_BASE = "http://localhost:3000";
const rawApiBase = process.env.NEXT_PUBLIC_API_BASE?.trim() || "";
const API_BASE = rawApiBase.length > 0 ? rawApiBase : DEFAULT_API_BASE;

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState<"PHARMACIST" | "ADMIN">("PHARMACIST");
  
  const [staff, setStaff] = useState<any[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "role" | "status" | "date">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [profile, setProfile] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileForm, setProfileForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
  });
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    dateOfBirth: '',
    pharmacistRole: 'PHARMACIST',
    licenseNumber: '',
    licenseState: '',
    licenseExpiry: '',
  });
  const [formErrors, setFormErrors] = useState({
    licenseNumber: '',
    licenseExpiry: '',
    general: '',
  });

  // Initialize activeTab from localStorage
  useEffect(() => {
    const savedTab = localStorage.getItem('admin-settings-active-tab');
    if (savedTab) {
      setActiveTab(savedTab);
    }
  }, []);

  // Save activeTab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('admin-settings-active-tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === "staff") {
      fetchStaff();
    } else if (activeTab === "profile") {
      fetchProfile();
    }
  }, [activeTab]);

  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showCreateModal) {
        setShowCreateModal(false);
      }
    };

    if (showCreateModal) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showCreateModal]);

  const fetchProfile = async () => {
    setLoadingProfile(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setProfileForm({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          phone: data.phone || '',
        });
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/update-profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(profileForm),
      });
      if (res.ok) {
        await fetchProfile();
        setProfileEditing(false);
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  const fetchStaff = async () => {
    setLoadingStaff(true);
    setFetchError(null);

    try {
      const pharmUrl = `${API_BASE}/api/auth/pharmacists`;
      const adminsUrl = `${API_BASE}/api/auth/admins`;
      
      console.log('📡 Fetching staff from:', { pharmUrl, adminsUrl });
      
      const [pharmacistsRes, adminsRes] = await Promise.all([
        fetch(pharmUrl, { credentials: 'include' }),
        fetch(adminsUrl, { credentials: 'include' }),
      ]);

      console.log('📡 Response status:', { 
        pharmacists: pharmacistsRes.status, 
        admins: adminsRes.status 
      });

      if (!pharmacistsRes.ok || !adminsRes.ok) {
        const errorMsg = `Failed to fetch staff. Pharmacists: ${pharmacistsRes.status}, Admins: ${adminsRes.status}. Ensure backend is running on ${API_BASE}`;
        console.error('❌ ' + errorMsg);
        setFetchError(errorMsg);
        setStaff([]);
        return;
      }

      const pharmacists = await pharmacistsRes.json();
      const admins = await adminsRes.json();

      console.log('✅ Successfully fetched:', { 
        pharmacistsCount: pharmacists.length, 
        adminsCount: admins.length 
      });

      const staffData = [
        ...pharmacists.map((p: any) => ({
          id: p.id,
          name: `${p.first_name} ${p.last_name}`,
          firstName: p.first_name,
          lastName: p.last_name,
          role: p.pharmacist_role === 'LEAD_PHARMACIST' ? 'Lead Pharmacist' : 'Pharmacist',
          status: p.is_active ? 'Active' : 'Inactive',
          isActive: p.is_active,
          date: p.created_at ? new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '',
          type: 'PHARMACIST',
          email: p.email,
          phone: p.phone,
        })),
        ...admins.map((a: any) => ({
          id: a.id,
          name: `${a.first_name} ${a.last_name}`,
          firstName: a.first_name,
          lastName: a.last_name,
          role: a.admin_level === 'SUPER' ? 'Super Admin' : 'Admin',
          status: a.is_active ? 'Active' : 'Inactive',
          isActive: a.is_active,
          date: a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '',
          type: 'ADMIN',
          email: a.email,
          phone: a.phone,
        })),
      ];

      setStaff(staffData);
      setFetchError(null);
    } catch (error: any) {
      const errorMsg = `Network error: ${error.message}. Check if backend is running on ${API_BASE}`;
      console.error('❌ ' + errorMsg, error);
      setFetchError(errorMsg);
      setStaff([]);
    } finally {
      setLoadingStaff(false);
    }
  };

  // Filter and sort staff data
  const getFilteredAndSortedStaff = () => {
    let filtered = staff.filter(member =>
      member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case "role":
          aValue = a.role.toLowerCase();
          bValue = b.role.toLowerCase();
          break;
        case "status":
          aValue = a.status;
          bValue = b.status;
          break;
        case "date":
          aValue = new Date(a.date);
          bValue = new Date(b.date);
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortOrder === "asc" ? -1 : 1;
      if (aValue > bValue) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  };

  const validateLicenseNumber = (licenseNumber: string): boolean => {
    // License number format: alphanumeric, typically with slashes or hyphens
    // Example: TS/PH/2024/001 or similar patterns
    // Allow letters, numbers, slashes, hyphens, dots, and spaces
    const licensePattern = /^[A-Z0-9\/\-\.\s]{5,30}$/i;
    return licensePattern.test(licenseNumber.trim());
  };

  const validateLicenseExpiry = (expiryDate: string): boolean => {
    if (!expiryDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(expiryDate);
    return expiry > today;
  };

  const validateForm = (): boolean => {
    const errors = {
      licenseNumber: '',
      licenseExpiry: '',
      general: '',
    };

    if (createType === 'PHARMACIST') {
      if (!validateLicenseNumber(formData.licenseNumber)) {
        errors.licenseNumber = 'License number must be 5-30 characters (letters, numbers, /, -, ., spaces allowed)';
      }

      if (!validateLicenseExpiry(formData.licenseExpiry)) {
        errors.licenseExpiry = 'License expiry date must be in the future';
      }
    }

    setFormErrors(errors);
    return !errors.licenseNumber && !errors.licenseExpiry;
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear previous errors
    setFormErrors({ licenseNumber: '', licenseExpiry: '', general: '' });
    
    // Validate form
    if (!validateForm()) {
      return;
    }
    setCreating(true);

    try {
      const endpoint = createType === 'PHARMACIST' ? '/api/auth/register/pharmacist' : '/api/auth/register/admin';
      const payload = createType === 'PHARMACIST' ? {
        first_name: formData.firstName,
        last_name: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        date_of_birth: formData.dateOfBirth || undefined,
        pharmacist_role: formData.pharmacistRole,
        pharmacist_license_number: formData.licenseNumber,
        license_state: formData.licenseState,
        license_expiry_date: formData.licenseExpiry,
      } : {
        first_name: formData.firstName,
        last_name: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
      };

      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        
        // Refresh the staff list from the database to show the newly created staff member
        await fetchStaff();
        
        setShowCreateModal(false);
        setFormData({
          firstName: '',
          lastName: '',
          email: '',
          phone: '',
          password: '',
          dateOfBirth: '',
          pharmacistRole: 'PHARMACIST',
          licenseNumber: '',
          licenseState: '',
          licenseExpiry: '',
        });
        setFormErrors({ licenseNumber: '', licenseExpiry: '', general: '' });
        alert(`${createType === "PHARMACIST" ? "Pharmacist" : "Admin"} created successfully!`);
      } else {
        const errorData = await response.json().catch(() => ({ message: 'Failed to create staff' }));
        setFormErrors({ ...formErrors, general: errorData.message || 'Failed to create staff. Please check all fields.' });
        console.error('Failed to create staff:', errorData);
      }
    } catch (error) {
      setFormErrors({ ...formErrors, general: 'Network error. Please try again.' });
      console.error('Error creating staff:', error);
    } finally {
      setCreating(false);
    }
  };

  

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }, 1000);
  };

  const tabs = [
    { id: "general", name: "General", icon: FiSettings },
    { id: "profile", name: "Profile", icon: FiUser },
    { id: "security", name: "Security", icon: FiLock },
    { id: "notifications", name: "Notifications", icon: FiBell },
    { id: "staff", name: "Staff Management", icon: FiUsers },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold bg-linear-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">Settings</h1>
        <p className="text-gray-600 mt-1">Manage your account and application settings</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Tabs */}
        <div className="w-full lg:w-64 shrink-0">
          <div className="bg-linear-to-br from-white via-gray-50 to-white rounded-xl border border-gray-200 p-2 shadow-sm hover:shadow-md transition-shadow">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  activeTab === tab.id
                    ? "bg-linear-to-r from-emerald-50 to-emerald-50 text-emerald-700 shadow-md border border-emerald-200"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <tab.icon size={20} />
                <span className="font-semibold">{tab.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Settings Content */}
        <div className="flex-1">
          <div className="bg-linear-to-br from-white via-gray-50 to-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            {/* General Settings */}
            {activeTab === "general" && (
              <div>
                <div className="px-6 py-5 border-b border-gray-100 bg-linear-to-r from-gray-50 to-transparent rounded-t-xl">
                  <h2 className="text-lg font-bold text-gray-900">General Settings</h2>
                  <p className="text-sm text-gray-600 font-medium mt-1">Configure your store settings</p>
                </div>
                <div className="p-6 space-y-6">
                  {/* Store Name */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Store Name
                    </label>
                    <input
                      type="text"
                      defaultValue="Bharath Pharmacy"
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-200 hover:border-gray-300 bg-white"
                    />
                  </div>

                  {/* Store Email */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Store Email
                    </label>
                    <input
                      type="email"
                      defaultValue="contact@bharathpharmacy.com"
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-200 hover:border-gray-300 bg-white"
                    />
                  </div>

                  {/* Store Phone */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Store Phone
                    </label>
                    <input
                      type="tel"
                      defaultValue="+91 98765 43210"
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                    />
                  </div>

                  {/* Currency */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Currency
                    </label>
                    <select className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition">
                      <option value="INR">Indian Rupee (₹)</option>
                      <option value="USD">US Dollar ($)</option>
                      <option value="EUR">Euro (€)</option>
                    </select>
                  </div>

                  {/* Timezone */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Timezone
                    </label>
                    <select className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition">
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">America/New_York (EST)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Profile Settings */}
            {activeTab === "profile" && (
              <div>
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Profile Settings</h2>
                    <p className="text-sm text-gray-500">Update your personal information</p>
                  </div>
                  {!profileEditing ? (
                    <button
                      onClick={() => setProfileEditing(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition font-medium"
                    >
                      <FiEdit2 size={18} /> Edit
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setProfileEditing(false)}
                        className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveProfile}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium"
                      >
                        <FiSave size={18} /> Save
                      </button>
                    </div>
                  )}
                </div>
                <div className="p-6 space-y-6">
                  {loadingProfile ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                    </div>
                  ) : profile ? (
                    <>
                      {/* Avatar */}
                      <div className="flex items-center space-x-6">
                        <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                          {profile.first_name?.charAt(0)}{profile.last_name?.charAt(0)}
                        </div>
                        <div>
                          <button className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors">
                            Change Avatar
                          </button>
                          <p className="text-sm text-gray-500 mt-1">JPG, PNG or GIF. Max 2MB.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* First Name */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            First Name
                          </label>
                          <input
                            type="text"
                            value={profileForm.first_name}
                            onChange={(e) => setProfileForm({...profileForm, first_name: e.target.value})}
                            readOnly={!profileEditing}
                            className={`w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition ${
                              profileEditing ? 'bg-white' : 'bg-gray-50'
                            }`}
                          />
                        </div>

                        {/* Last Name */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Last Name
                          </label>
                          <input
                            type="text"
                            value={profileForm.last_name}
                            onChange={(e) => setProfileForm({...profileForm, last_name: e.target.value})}
                            readOnly={!profileEditing}
                            className={`w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition ${
                              profileEditing ? 'bg-white' : 'bg-gray-50'
                            }`}
                          />
                        </div>
                      </div>

                      {/* Email */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={profile.email || ''}
                          readOnly
                          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition bg-gray-50"
                        />
                      </div>

                      {/* Phone */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                          readOnly={!profileEditing}
                          className={`w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition ${
                            profileEditing ? 'bg-white' : 'bg-gray-50'
                          }`}
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* User Type */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Account Type
                          </label>
                          <input
                            type="text"
                            value={profile.user_type || ''}
                            readOnly
                            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition bg-gray-50"
                          />
                        </div>

                        {/* Admin Level */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Admin Level
                          </label>
                          <input
                            type="text"
                            value={profile.admin_level ? (profile.admin_level === 'SUPER' ? 'Super' : 'Standard') : 'N/A'}
                            readOnly
                            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition bg-gray-50"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      Failed to load profile data
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Security Settings */}
            {activeTab === "security" && (
              <div>
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="text-lg font-semibold text-gray-900">Security Settings</h2>
                  <p className="text-sm text-gray-500">Manage your security preferences</p>
                </div>
                <div className="p-6 space-y-6">
                  {/* Change Password */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-medium text-gray-900 mb-4">Change Password</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Current Password
                        </label>
                        <input
                          type="password"
                          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          New Password
                        </label>
                        <input
                          type="password"
                          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                        />
                      </div>
                      <button className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition-colors">
                        Update Password
                      </button>
                    </div>
                  </div>

                  {/* Two Factor Authentication */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h3 className="font-medium text-gray-900">Two-Factor Authentication</h3>
                      <p className="text-sm text-gray-500">Add an extra layer of security</p>
                    </div>
                    <button className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors">
                      Enable
                    </button>
                  </div>

                  {/* Active Sessions */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-medium text-gray-900 mb-4">Active Sessions</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-100">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-emerald-100 rounded-lg">
                            <FiGlobe className="text-emerald-600" size={20} />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">Current Session</p>
                            <p className="text-sm text-gray-500">Chrome on Windows • Active now</p>
                          </div>
                        </div>
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                          Current
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Notification Settings */}
            {activeTab === "notifications" && (
              <div>
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="text-lg font-semibold text-gray-900">Notification Settings</h2>
                  <p className="text-sm text-gray-500">Manage how you receive notifications</p>
                </div>
                <div className="p-6 space-y-6">
                  {/* Email Notifications */}
                  <div>
                    <h3 className="font-medium text-gray-900 mb-4">Email Notifications</h3>
                    <div className="space-y-4">
                      {[
                        { title: "New Orders", desc: "Get notified when a new order is placed" },
                        { title: "Order Updates", desc: "Updates on order status changes" },
                        { title: "Low Stock Alerts", desc: "When products are running low" },
                        { title: "Customer Reviews", desc: "New reviews on products" },
                        { title: "Weekly Reports", desc: "Weekly summary of store performance" },
                      ].map((item, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900">{item.title}</p>
                            <p className="text-sm text-gray-500">{item.desc}</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" defaultChecked className="sr-only peer" />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-500/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Push Notifications */}
                  <div>
                    <h3 className="font-medium text-gray-900 mb-4">Push Notifications</h3>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">Enable Push Notifications</p>
                        <p className="text-sm text-gray-500">Receive real-time updates in browser</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-500/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Staff Management */}
            {activeTab === "staff" && (
              <div>
                <div className="px-6 py-5 border-b border-gray-100 bg-linear-to-r from-gray-50 to-transparent flex justify-between items-center rounded-t-xl">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Staff Management</h2>
                    <p className="text-sm text-gray-600 font-medium mt-1">
                      Manage pharmacist and admin accounts 
                      {!loadingStaff && (
                        <span className="ml-2 text-xs bg-gray-100 px-2 py-1 rounded-full">
                          {getFilteredAndSortedStaff().length} of {staff.length} staff
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => fetchStaff()}
                      disabled={loadingStaff}
                      className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition font-medium disabled:opacity-50"
                    >
                      <FiRefreshCw size={18} className={loadingStaff ? "animate-spin" : ""} />
                    </button>
                    <button 
                      onClick={() => {
                        setCreateType("PHARMACIST");
                        // reset create form to blank values to avoid showing profile data
                        setFormData({
                          firstName: '',
                          lastName: '',
                          email: '',
                          phone: '',
                          password: '',
                          dateOfBirth: '',
                          pharmacistRole: 'PHARMACIST',
                          licenseNumber: '',
                          licenseState: '',
                          licenseExpiry: '',
                        });
                        setFormErrors({ licenseNumber: '', licenseExpiry: '', general: '' });
                        setShowCreateModal(true);
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 shadow-lg shadow-emerald-500/20 text-white rounded-lg hover:bg-emerald-700 transition font-semibold"
                    >
                      <FiPlus size={18} /> Add New Staff
                    </button>
                  </div>
                </div>
                
                {/* Search and Sort Controls */}
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Search Bar */}
                    <div className="flex-1 relative">
                      <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        type="text"
                        placeholder="Search by name, role, or email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none text-sm"
                      />
                    </div>
                    
                    {/* Sort Dropdown */}
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-700 whitespace-nowrap">Sort by:</span>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as "name" | "role" | "status" | "date")}
                        className="px-3 py-2.5 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none text-sm"
                      >
                        <option value="name">Name</option>
                        <option value="role">Role</option>
                        <option value="status">Status</option>
                        <option value="date">Date Added</option>
                      </select>
                      
                      <button
                        onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                        className="p-2.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-all"
                      >
                        <FiChevronDown 
                          size={16} 
                          className={`transition-transform ${sortOrder === "desc" ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="p-6">
                  {/* Error Message */}
                  {fetchError && (
                    <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 w-5 h-5 text-red-500 mt-0.5">
                          <svg fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm font-semibold text-red-800 mb-1">Failed to Load Staff</h3>
                          <p className="text-sm text-red-700">{fetchError}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Staff List */}
                  <div className="overflow-x-auto">
                    {loadingStaff ? (
                      <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                      </div>
                    ) : staff.length === 0 ? (
                      <div className="text-center py-12">
                        <FiUsers className="mx-auto h-12 w-12 text-gray-400 mb-3" />
                        <h3 className="text-lg font-medium text-gray-900 mb-1">No staff members found</h3>
                        <p className="text-gray-500">Create your first staff member to get started.</p>
                      </div>
                    ) : (
                      <table className="w-full text-left">
                        <thead>
                          <tr className="text-gray-400 text-xs uppercase tracking-wider border-b border-gray-100">
                            <th className="px-4 py-3 font-semibold">Name</th>
                            <th className="px-4 py-3 font-semibold">Role</th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-4 py-3 font-semibold">Added On</th>
                            <th className="px-4 py-3 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {getFilteredAndSortedStaff().map((member, i) => (
                            <tr key={member.id} className="hover:bg-gray-50/50 transition-colors">
                              <td className="px-4 py-4">
                                <div className="font-semibold text-gray-900">{member.name}</div>
                              </td>
                              <td className="px-4 py-4">
                                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                                  member.type === "ADMIN" ? "bg-amber-100 text-amber-700 border border-amber-200" : "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                }`}>
                                  {member.role}
                                </span>
                              </td>
                              <td className="px-4 py-4">
                                <span className={`flex items-center gap-1.5 text-xs font-bold ${
                                  member.status === "Active" ? "text-green-600" : "text-red-600"
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    member.status === "Active" 
                                      ? "bg-green-500 animate-pulse" 
                                      : "bg-red-500"
                                  }`}></span>
                                  {member.status}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-500 font-medium">{member.date}</td>
                              <td className="px-4 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button 
                                    className="text-gray-400 hover:text-red-500 transition p-1.5 hover:bg-red-50 rounded-lg"
                                    title="Delete staff member"
                                  >
                                    <FiTrash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Save Button */}
            <div className="px-6 py-5 border-t border-gray-100 flex justify-end bg-linear-to-r from-gray-50 to-transparent rounded-b-xl">
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center px-6 py-3 bg-linear-to-r from-emerald-500 to-emerald-600 hover:shadow-lg hover:shadow-emerald-500/30 disabled:opacity-50 text-white font-semibold rounded-lg transition-all duration-200"
              >
                {saving ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </>
                ) : saved ? (
                  <>
                    <FiCheck className="mr-2" />
                    Saved!
                  </>
                ) : (
                  <>
                    <FiSave className="mr-2" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Create Staff Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-white/20 animate-in zoom-in duration-300">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-linear-to-r from-gray-50/50 to-transparent rounded-t-2xl">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Add Staff Member</h2>
                <p className="text-sm text-gray-500 font-medium">Create a new pharmacist or admin account</p>
              </div>
              <button 
                onClick={() => {
                  setShowCreateModal(false);
                  setFormErrors({ licenseNumber: '', licenseExpiry: '', general: '' });
                }}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-900 transition-all"
              >
                <FiPlus className="rotate-45" size={20} />
              </button>
            </div>
            
            <form className="p-5" onSubmit={handleCreateStaff} autoComplete="off">
              {/* General Error Display */}
              {formErrors.general && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                  <span className="text-red-600 text-sm font-medium">⚠️ {formErrors.general}</span>
                </div>
              )}
              
              <div className="flex flex-col lg:flex-row gap-6">
                {/* Role Selection Sidebar */}
                <div className="lg:w-80 shrink-0">
                  <div className="bg-gray-50 rounded-xl p-4">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Account Type</h3>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCreateType("PHARMACIST");
                          setFormErrors({ licenseNumber: '', licenseExpiry: '', general: '' });
                        }}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all duration-200 ${
                          createType === "PHARMACIST" 
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm" 
                            : "border-transparent hover:border-gray-200 text-gray-500 hover:bg-white"
                        }`}
                      >
                        <FiPackage size={20} />
                        <div className="text-left">
                          <div className="font-semibold text-sm">Pharmacist</div>
                          <div className="text-xs opacity-70">Manage orders & inventory</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateType("ADMIN");
                          setFormErrors({ licenseNumber: '', licenseExpiry: '', general: '' });
                        }}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all duration-200 ${
                          createType === "ADMIN" 
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm" 
                            : "border-transparent hover:border-gray-200 text-gray-500 hover:bg-white"
                        }`}
                      >
                        <FiShield size={20} />
                        <div className="text-left">
                          <div className="font-semibold text-sm">Admin</div>
                          <div className="text-xs opacity-70">Manage store & system</div>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="flex-1 min-w-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-gray-700">First Name</label>
                      <input 
                        type="text" 
                        required 
                        value={formData.firstName}
                        onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none text-sm" 
                        placeholder="Jack" 
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-gray-700">Last Name</label>
                      <input 
                        type="text" 
                        required 
                        value={formData.lastName}
                        onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none text-sm" 
                        placeholder="Sparrow" 
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-gray-700">Email</label>
                      <input 
                        type="email" 
                        name="create_email"
                        autoComplete="off"
                        required 
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none text-sm" 
                        placeholder="staff@bharathpharmacy.com" 
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-gray-700">Phone</label>
                      <input 
                        type="tel" 
                        required 
                        value={formData.phone}
                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none text-sm" 
                        placeholder="9876543210" 
                      />
                    </div>
                    {createType === "PHARMACIST" && (
                      <>
                        <div className="space-y-1">
                          <label className="text-sm font-semibold text-gray-700">Pharmacist Role</label>
                          <select 
                            required 
                            value={formData.pharmacistRole}
                            onChange={(e) => setFormData({...formData, pharmacistRole: e.target.value})}
                            className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none text-sm" 
                          >
                            <option value="PHARMACIST">Pharmacist</option>
                            <option value="LEAD_PHARMACIST">Lead Pharmacist</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-semibold text-gray-700">Date of Birth</label>
                          <input 
                            type="date" 
                            value={formData.dateOfBirth}
                            onChange={(e) => setFormData({...formData, dateOfBirth: e.target.value})}
                            className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none text-sm" 
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-semibold text-gray-700">License Number</label>
                          <input 
                            type="text" 
                            required 
                            value={formData.licenseNumber}
                            onChange={(e) => {
                              setFormData({...formData, licenseNumber: e.target.value});
                              if (formErrors.licenseNumber) {
                                setFormErrors({...formErrors, licenseNumber: ''});
                              }
                            }}
                            className={`w-full px-3 py-2.5 bg-gray-50 border rounded-lg focus:ring-2 focus:bg-white transition-all outline-none text-sm ${
                              formErrors.licenseNumber 
                                ? 'border-red-300 focus:ring-red-500/20 focus:border-red-500' 
                                : 'border-gray-200 focus:ring-emerald-500/20 focus:border-emerald-500'
                            }`}
                            placeholder="TS/PH/2024/001" 
                          />
                          {formErrors.licenseNumber && (
                            <p className="text-xs text-red-600 mt-1">{formErrors.licenseNumber}</p>
                          )}
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-semibold text-gray-700">License State</label>
                          <select 
                            required 
                            value={formData.licenseState}
                            onChange={(e) => setFormData({...formData, licenseState: e.target.value})}
                            className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none text-sm" 
                          >
                            <option value="">Select State</option>
                            <option value="Andhra Pradesh">Andhra Pradesh</option>
                            <option value="Telangana">Telangana</option>
                            <option value="Karnataka">Karnataka</option>
                            <option value="Tamil Nadu">Tamil Nadu</option>
                            <option value="Kerala">Kerala</option>
                            <option value="Maharashtra">Maharashtra</option>
                            <option value="Gujarat">Gujarat</option>
                            <option value="Rajasthan">Rajasthan</option>
                            <option value="Delhi">Delhi</option>
                            <option value="West Bengal">West Bengal</option>
                            <option value="Uttar Pradesh">Uttar Pradesh</option>
                            <option value="Madhya Pradesh">Madhya Pradesh</option>
                            <option value="Bihar">Bihar</option>
                            <option value="Odisha">Odisha</option>
                            <option value="Punjab">Punjab</option>
                            <option value="Haryana">Haryana</option>
                            <option value="Assam">Assam</option>
                            <option value="Jharkhand">Jharkhand</option>
                            <option value="Chhattisgarh">Chhattisgarh</option>
                            <option value="Uttarakhand">Uttarakhand</option>
                            <option value="Himachal Pradesh">Himachal Pradesh</option>
                            <option value="Jammu and Kashmir">Jammu and Kashmir</option>
                            <option value="Goa">Goa</option>
                            <option value="Tripura">Tripura</option>
                            <option value="Meghalaya">Meghalaya</option>
                            <option value="Manipur">Manipur</option>
                            <option value="Nagaland">Nagaland</option>
                            <option value="Arunachal Pradesh">Arunachal Pradesh</option>
                            <option value="Mizoram">Mizoram</option>
                            <option value="Sikkim">Sikkim</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-semibold text-gray-700">License Expiry</label>
                          <input 
                            type="date" 
                            required 
                            value={formData.licenseExpiry}
                            onChange={(e) => {
                              setFormData({...formData, licenseExpiry: e.target.value});
                              if (formErrors.licenseExpiry) {
                                setFormErrors({...formErrors, licenseExpiry: ''});
                              }
                            }}
                            min={new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0]}
                            className={`w-full px-3 py-2.5 bg-gray-50 border rounded-lg focus:ring-2 focus:bg-white transition-all outline-none text-sm ${
                              formErrors.licenseExpiry 
                                ? 'border-red-300 focus:ring-red-500/20 focus:border-red-500' 
                                : 'border-gray-200 focus:ring-emerald-500/20 focus:border-emerald-500'
                            }`}
                          />
                          {formErrors.licenseExpiry && (
                            <p className="text-xs text-red-600 mt-1">{formErrors.licenseExpiry}</p>
                          )}
                          <p className="text-xs text-gray-400 mt-1">License must be valid beyond today</p>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="space-y-1 mb-6">
                    <label className="text-sm font-semibold text-gray-700">Password</label>
                    <input 
                      type="password" 
                      name="create_password"
                      autoComplete="new-password"
                      required 
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none text-sm" 
                      placeholder="••••••••" 
                    />
                    <p className="text-xs text-gray-400 mt-1">Minimum 8 characters with number & symbol</p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <button 
                      type="button" 
                      onClick={() => {
                        setShowCreateModal(false);
                        setFormErrors({ licenseNumber: '', licenseExpiry: '', general: '' });
                      }}
                      className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-all duration-200"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={creating}
                      className="flex-1 px-4 py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-all duration-200 shadow-sm"
                    >
                      {creating ? 'Creating...' : `Create ${createType === "PHARMACIST" ? "Pharmacist" : "Admin"}`}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      
    </div>
  );
}
