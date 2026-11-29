import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Asset, 
  Loan, 
  Ticket, 
  Vendor, 
  KnowledgeArticle, 
  AuditLog, 
  UserProfile, 
  TicketStatus,
  AssetCategoryType,
  TicketPriority,
  MaintenanceSchedule,
  MaintenanceStatus,
  MeetingRoom,
  RoomReservation,
  Contract,
  AssetMovement
} from './types';
import { gabahApi } from './services/gabahApi';
import { GabahService } from './services/gabahService';

import { HeaderNavbar } from './components/HeaderNavbar';
import { Sidebar, NavTab } from './components/Sidebar';
import { getDefaultNavTabForRole, isNavTabAllowedForRole, isSuperadminNavigationAllowed } from './navigation/roleNavigation';
// API collections are already scoped by the authoritative backend policy.
import { DashboardView } from './components/views/DashboardView';
import { AssetsView } from './components/views/AssetsView';
import { MaintenanceView } from './components/views/MaintenanceView';
import { LoansView } from './components/views/LoansView';
import { TicketsView } from './components/views/TicketsView';
import { LicensesView } from './components/views/LicensesView';
import { VendorsView } from './components/views/VendorsView';
import { KnowledgeBaseView } from './components/views/KnowledgeBaseView';
import { ReportsView } from './components/views/ReportsView';
import { ContractsView } from './components/views/ContractsView';
import { CreateContractModal } from './components/modals/CreateContractModal';
import { MyAssetsView } from './components/views/MyAssetsView';
import { MeetingRoomsView } from './components/views/MeetingRoomsView';

import { CreateAssetModal } from './components/modals/CreateAssetModal';
import { CreateLoanModal } from './components/modals/CreateLoanModal';
import { CreateTicketModal } from './components/modals/CreateTicketModal';
import { AssetDetailModal } from './components/modals/AssetDetailModal';
import { QRCodeModal } from './components/modals/QRCodeModal';
import { QRScannerModal } from './components/modals/QRScannerModal';
import { BastDocumentModal } from './components/modals/BastDocumentModal';
import { AdministrationModal } from './components/modals/AdministrationModal';
import { GlobalSearchModal } from './components/modals/GlobalSearchModal';
import { EditAssetModal } from './components/modals/EditAssetModal';
import { LandingPage } from './components/landing/LandingPage';
import { LoginPage } from './components/auth/LoginPage';
import { ChangePasswordModal } from './components/modals/ChangePasswordModal';
import { AssetImportModal } from './components/modals/AssetImportModal';
import { CheckCircle2, AlertTriangle, Info, RefreshCw } from 'lucide-react';

export default function App() {
  // Authoritative server-backed state
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeArticle[]>([]);
  const [maintenanceSchedules, setMaintenanceSchedules] = useState<MaintenanceSchedule[]>([]);
  const [meetingRooms, setMeetingRooms] = useState<MeetingRoom[]>([]);
  const [roomReservations, setRoomReservations] = useState<RoomReservation[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [isCreateContractModalOpen, setIsCreateContractModalOpen] = useState(false);
  const [contractForLinkedTicket, setContractForLinkedTicket] = useState<Contract | null>(null);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isAssetImportOpen, setIsAssetImportOpen] = useState(false);
  const [movements, setMovements] = useState<AssetMovement[]>([]);

  // No default authenticated user: signed-out visitors get null until login
  // succeeds (prevents ghost sessions appearing after logout).
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeModuleKeys, setActiveModuleKeys] = useState<string[] | null>(null);
  const [moduleStatusLoadFailed, setModuleStatusLoadFailed] = useState(false);
  const [dataLoadErrors, setDataLoadErrors] = useState<string[]>([]);
  const [loginEmail, setLoginEmail] = useState('');
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [meetingCategoryFilter, setMeetingCategoryFilter] = useState<'all' | 'consumption' | 'documentation' | 'it_facilities' | 'ga_facilities' | 'high_priority'>('all');
  // Default to 'portal' to show working application immediately
  // Initial view mode follows the actual session state: only enter the portal
  // when a token exists (validated by initAuth below); otherwise show the login
  // flow. Prevents being stuck in the portal shell after logout/stale session.
  const [viewMode, setViewMode] = useState<'landing' | 'login' | 'portal'>('login');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modals state
  const [isCreateAssetModalOpen, setIsCreateAssetModalOpen] = useState(false);
  const [isCreateLoanModalOpen, setIsCreateLoanModalOpen] = useState(false);
  const [isCreateTicketModalOpen, setIsCreateTicketModalOpen] = useState(false);
  const [preselectedTicketAssetId, setPreselectedTicketAssetId] = useState<string | undefined>(undefined);
  const [isScannerModalOpen, setIsScannerModalOpen] = useState(false);
  const [linkedTicketContractId, setLinkedTicketContractId] = useState<string | undefined>(undefined);
  const [selectedAssetForDetail, setSelectedAssetForDetail] = useState<Asset | null>(null);
  const [selectedAssetForEdit, setSelectedAssetForEdit] = useState<Asset | null>(null);
  const [selectedAssetForQr, setSelectedAssetForQr] = useState<Asset | null>(null);
  const [selectedLoanForBast, setSelectedLoanForBast] = useState<Loan | null>(null);
  const [selectedAssetForBast, setSelectedAssetForBast] = useState<Asset | null>(null);
  const [isAdministrationModalOpen, setIsAdministrationModalOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);

  const handleOpenNewTicketModal = () => {
    setPreselectedTicketAssetId(undefined);
    setIsCreateTicketModalOpen(true);
  };

  const handleReportAssetTicket = (ast: Asset) => {
    setPreselectedTicketAssetId(ast.id);
    setIsCreateTicketModalOpen(true);
  };

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'warning' | 'info'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'warning' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch all authoritative data from Backend API
  // Prevent an older user's in-flight API response from repopulating state after an identity change.
  const dataRefreshGeneration = useRef(0);
  const sessionExpiredHandled = useRef(false);
  const clearRoleScopedData = () => {
    setAssets([]);
    setLoans([]);
    setTickets([]);
    setAuditLogs([]);
    setAllUsers([]);
    setVendors([]);
    setKnowledgeBase([]);
    setMaintenanceSchedules([]);
    setMeetingRooms([]);
    setRoomReservations([]);
    setContracts([]);
    setMovements([]);
    setActiveModuleKeys(null);
    setModuleStatusLoadFailed(false);
    setDataLoadErrors([]);
    setSelectedAssetForDetail(null);
    setSelectedAssetForEdit(null);
    setSelectedAssetForQr(null);
    setSelectedLoanForBast(null);
    setSelectedAssetForBast(null);
    setPreselectedTicketAssetId(undefined);
    setContractForLinkedTicket(null);
    setLinkedTicketContractId(undefined);
    setIsCreateAssetModalOpen(false);
    setIsCreateLoanModalOpen(false);
    setIsCreateTicketModalOpen(false);
    setIsCreateContractModalOpen(false);
    setIsChangePasswordOpen(false);
    setIsAssetImportOpen(false);
    setIsScannerModalOpen(false);
    setIsGlobalSearchOpen(false);
    setIsAdministrationModalOpen(false);
  };

  const handleSessionExpired = () => {
    if (sessionExpiredHandled.current) return;
    sessionExpiredHandled.current = true;
    dataRefreshGeneration.current += 1;
    clearRoleScopedData();
    setCurrentUser(null);
    setViewMode('login');
    setIsLoading(false);
    setToastMessage({ text: 'Sesi berakhir karena hak akses berubah atau sudah dicabut. Silakan login kembali.', type: 'warning' });
  };

  useEffect(() => {
    const onSessionExpired = () => handleSessionExpired();
    window.addEventListener('gabah:session-expired', onSessionExpired);
    return () => window.removeEventListener('gabah:session-expired', onSessionExpired);
  }, []);

  const refreshData = useCallback(async () => {
    const generation = dataRefreshGeneration.current;
    try {
      setIsLoading(true);
      const results = await Promise.allSettled([
        gabahApi.getAssets(),
        gabahApi.getLoans(),
        gabahApi.getTickets(),
        gabahApi.getAuditLogs(),
        gabahApi.getUsers(),
        gabahApi.getMeetingRooms(),
        gabahApi.getRoomReservations(),
        gabahApi.getContracts(),
        gabahApi.getMaintenances(),
        gabahApi.getVendors(),
        gabahApi.getKnowledgeArticles(),
        gabahApi.getMovements(),
      ]);

      // A role switch/logout may have happened while these requests were in flight.
      // Never commit a response captured under the previous authenticated identity.
      if (generation !== dataRefreshGeneration.current) return;

      // A revoked/expired session invalidates the entire authenticated view. Handle
      // it before committing any of the other collection responses.
      const unauthorized = results.find(result =>
        result.status === 'rejected' && (result.reason as any)?.status === 401
      );
      if (unauthorized && unauthorized.status === 'rejected') throw unauthorized.reason;

      const failedSources: string[] = [];
      const applyCollection = (index: number, label: string, setter: (value: any[]) => void) => {
        const result = results[index];
        if (result.status === 'fulfilled' && Array.isArray(result.value)) {
          // An empty successful response is authoritative and must clear old/demo data.
          setter(result.value);
          return;
        }
        if (result.status === 'rejected' && (result.reason as any)?.status === 403) {
          // A forbidden collection is not visible to this persona; clear any stale
          // data left by a previous identity rather than retaining it in memory.
          setter([]);
          return;
        }
        // Network/5xx/invalid responses are not empty datasets. Keep the last known
        // good value and report the failed source so the user can retry.
        failedSources.push(label);
      };

      applyCollection(0, 'Aset', setAssets);
      applyCollection(1, 'Peminjaman', setLoans);
      applyCollection(2, 'Tiket', setTickets);
      applyCollection(3, 'Audit log', setAuditLogs);
      applyCollection(4, 'Pengguna', setAllUsers);
      applyCollection(5, 'Ruang rapat', setMeetingRooms);
      applyCollection(6, 'Reservasi ruang', setRoomReservations);
      applyCollection(7, 'Kontrak', setContracts);
      applyCollection(8, 'Pemeliharaan', setMaintenanceSchedules);
      applyCollection(9, 'Vendor', setVendors);
      applyCollection(10, 'Knowledge base', setKnowledgeBase);
      applyCollection(11, 'Pergerakan aset', setMovements);
      setDataLoadErrors(failedSources);
    } catch (err: any) {
      if (err?.status === 401 && generation === dataRefreshGeneration.current) {
        handleSessionExpired();
      } else {
        console.error('Failed to fetch authoritative backend data:', err);
        if (generation === dataRefreshGeneration.current) {
          setDataLoadErrors(['Data aplikasi']);
        }
      }
    } finally {
      if (generation === dataRefreshGeneration.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    async function initAuth() {
      try {
        // The browser never reads the HttpOnly cookie. Ask the server whether
        // the browser already has a valid session; anonymous users go to login.
        const me = await Promise.race([
          gabahApi.getMe().catch(() => null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 10000)),
        ]);
        if (me) {
          sessionExpiredHandled.current = false;
          dataRefreshGeneration.current += 1;
          clearRoleScopedData();
          setCurrentUser(me);
          // Do not block auth initialization on bulk data refresh. Start it
          // only after a valid session is confirmed; anonymous visitors must
          // not trigger authenticated collection requests.
          void refreshData();
        } else setViewMode('login');
      } catch (err) {
        console.warn('Auth initialization:', err);
        setViewMode('login');
      }
    }
    initAuth();
  }, [refreshData]);

  // Handle Role Switch (SECURITY CR-01: identity changes ONLY when the server
  // confirms the switch and returns a fresh session token; no local fallback
  // that would simulate a role change the server refused.)
  const handleSelectUser = async (user: UserProfile) => {
    try {
      const res = await gabahApi.switchRole(user.id);
      const targetUser = res?.user || res?.data?.user;
      if (!targetUser) {
        showToast('Alih peran ditolak oleh server.', 'warning');
        return;
      }
      sessionExpiredHandled.current = false;
      dataRefreshGeneration.current += 1;
      clearRoleScopedData();
      setCurrentUser(targetUser);
      setCurrentTab('dashboard');
      setMeetingCategoryFilter('all');
      showToast(`Berpindah akun aktif: ${targetUser.name} (${targetUser.role_label || targetUser.role})`, 'info');
      await refreshData();
    } catch (err: any) {
      showToast(err?.message || 'Alih peran ditolak oleh server.', 'warning');
    }
  };

  const refreshModuleStatuses = useCallback(async () => {
    setModuleStatusLoadFailed(false);
    try {
      const modules = await gabahApi.getModules();
      setActiveModuleKeys(modules.filter(module => module.is_active).map(module => module.module_key));
    } catch (error: any) {
      if (error?.status === 401) {
        handleSessionExpired();
        return;
      }
      // Do not expose navigation when the global module registry cannot be
      // verified. Backend enforcement is authoritative and also fails closed.
      setActiveModuleKeys(null);
      setModuleStatusLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setActiveModuleKeys(null);
      return;
    }
    void refreshModuleStatuses();
  }, [currentUser?.id, refreshModuleStatuses]);

  // Keep the rendered page inside the authenticated user's navigation policy.
  // This is a UI guard only; server-side authorization remains authoritative.
  const isModuleAvailable = (tab: NavTab) => activeModuleKeys !== null && activeModuleKeys.includes(tab);
  const fallbackRoleTab = currentUser
    ? getDefaultNavTabForRole(currentUser.role, currentUser.permission_keys, activeModuleKeys ?? [])
    : null;
  const activeTab: NavTab | null = currentUser
    ? (isNavTabAllowedForRole(currentUser.role, currentTab, currentUser.permission_keys) && isModuleAvailable(currentTab)
      ? currentTab
      : fallbackRoleTab)
    : 'dashboard';

  const navigateToTab = (tab: NavTab) => {
    if (!currentUser || !isNavTabAllowedForRole(currentUser.role, tab, currentUser.permission_keys) || !isModuleAvailable(tab)) {
      showToast('Menu tersebut tidak tersedia untuk peran Anda.', 'warning');
      return;
    }
    if (tab === 'meeting_rooms') setMeetingCategoryFilter('all');
    setCurrentTab(tab);
  };

  // 1. Create Asset (Handled Authoritatively by Backend Engine)
  const handleCreateAsset = async (data: Partial<Asset>) => {
    try {
      const created = await gabahApi.createAsset({
        category_name_or_code: (data as any).category_code || data.subcategory || data.category_type || 'HLT',
        owner_division: data.owner_division,
        name: data.name || 'Aset Baru',
        corporate_asset_number: data.corporate_asset_number || null,
        brand: data.brand,
        model: data.model,
        serial_number: data.serial_number,
        specifications: data.specifications,
        purchase_date: data.purchase_date,
        purchase_price: data.purchase_price,
        warranty_until: data.warranty_until || (data as any).warranty_expiry,
        location: data.location,
        // T2B-2: relasi lokasi fisik aset diteruskan ke backend.
        asset_location_id: data.asset_location_id,
        is_loanable: data.is_loanable,
        condition: data.condition || 'new',
        license_detail: data.license_detail,
        notes: data.notes,
      });

      showToast(`Aset berhasil didaftarkan: ${created.asset_number}`);
      setIsCreateAssetModalOpen(false);
      await refreshData();
    } catch (err: any) {
      showToast(`Gagal mendaftarkan aset: ${err.message}`, 'warning');
    }
  };

  // 2. Update Asset (Authoritative Backend)
  const handleUpdateAsset = async (updatedAsset: Asset) => {
    try {
      const saved = await gabahApi.updateAsset(updatedAsset.id, {
        // Keep the edit form and API payload aligned: fields omitted here were
        // silently discarded even though the modal let the operator edit them.
        name: updatedAsset.name,
        brand: updatedAsset.brand,
        model: updatedAsset.model,
        serial_number: updatedAsset.serial_number,
        specifications: updatedAsset.specifications,
        corporate_asset_number: updatedAsset.corporate_asset_number,
        location: updatedAsset.location,
        // T2B-2: relasi lokasi fisik aset ikut diperbarui bila ada.
        asset_location_id: updatedAsset.asset_location_id,
        condition: updatedAsset.condition,
        is_loanable: updatedAsset.is_loanable,
        notes: updatedAsset.notes,
      });

      if (selectedAssetForDetail?.id === saved.id) {
        setSelectedAssetForDetail(saved);
      }
      showToast(`Aset ${saved.asset_number} diperbarui (Accurate: ${saved.corporate_asset_number || '-'}).`);
      await refreshData();
    } catch (err: any) {
      showToast(`Gagal memperbarui aset: ${err.message}`, 'warning');
    }
  };

  // 3. Request Loan (Atomic Backend Schedule Collision Detection & Multi-Asset Support)
  const handleRequestLoan = async (data: {
    asset_id?: string;
    asset_ids?: string[];
    purpose: string;
    start_date: string;
    due_date: string;
    borrower_phone: string;
  }) => {
    try {
      if (data.asset_ids && data.asset_ids.length > 1) {
        const res = await gabahApi.requestBatchLoans({
          asset_ids: data.asset_ids,
          borrower_id: currentUser.id,
          purpose: data.purpose,
          start_date: data.start_date,
          due_date: data.due_date,
          borrower_phone: data.borrower_phone,
        });
        showToast(`${res.count || data.asset_ids.length} Permohonan pinjaman berhasil diajukan! Tiket diteruskan independen ke divisi terkait (IT/GA).`);
      } else {
        const targetAssetId = data.asset_ids?.[0] || data.asset_id || '';
        const newLoan = await gabahApi.requestLoan({
          asset_id: targetAssetId,
          borrower_id: currentUser.id,
          purpose: data.purpose,
          start_date: data.start_date,
          due_date: data.due_date,
          borrower_phone: data.borrower_phone,
        });
        showToast(`Reservasi ${newLoan.loan_number} (${newLoan.asset_name}) berhasil diajukan! Menunggu persetujuan.`);
      }

      setIsCreateLoanModalOpen(false);
      await refreshData();
    } catch (err: any) {
      showToast(err.message || 'Gagal mengajukan peminjaman', 'warning');
    }
  };

  // 4. Approve Loan
  const handleApproveLoan = async (loanId: string) => {
    try {
      const approved = await gabahApi.approveLoan(loanId);
      showToast(`Reservasi ${approved.loan_number} telah disetujui! Siap serah terima.`);
      await refreshData();
    } catch (err: any) {
      showToast(err.message || 'Gagal menyetujui peminjaman', 'warning');
    }
  };

  // 5. Reject Loan
  const handleRejectLoan = async (loanId: string, reason: string) => {
    try {
      const rejected = await gabahApi.rejectLoan(loanId, reason);
      showToast(`Reservasi ${rejected.loan_number} ditolak. Peminjam telah diberi notifikasi.`, 'info');
      await refreshData();
    } catch (err: any) {
      showToast(err.message || 'Gagal menolak peminjaman', 'warning');
      await refreshData();
    }
  };

  // 6. Handover Loan (Status to Active & Asset to Loaned)
  const handleHandoverLoan = async (loanId: string) => {
    try {
      const activeLoan = await gabahApi.handoverLoan(loanId, 'Serah terima fisik terverifikasi');
      showToast(`Serah terima aset selesai! ${activeLoan.loan_number} kini berstatus aktif.`);
      await refreshData();
    } catch (err: any) {
      showToast(err.message || 'Gagal melakukan serah terima', 'warning');
    }
  };

  // 7. Return Loan (Status to Returned, Condition Verified, Asset Restored)
  const handleReturnLoan = async (loanId: string, condition: string, notes: string): Promise<boolean> => {
    let returnedLoan;
    try {
      returnedLoan = await gabahApi.returnLoan(loanId, condition, notes);
    } catch (err: any) {
      showToast(err.message || 'Gagal memproses pengembalian', 'warning');
      return false;
    }

    showToast(`Aset peminjaman ${returnedLoan.loan_number} berhasil dikembalikan ke inventaris.`);
    // The physical return has succeeded. A refresh failure must not make the
    // user repeat an already-committed return transaction.
    try {
      await refreshData();
    } catch {
      showToast('Pengembalian berhasil, tetapi daftar belum dapat diperbarui. Muat ulang data untuk melihat status terbaru.', 'warning');
    }
    return true;
  };

  // Direct BAST generation keeps permanent asset assignment separate from a loan.
  const handleGenerateBastForAsset = (ast: Asset) => {
    const existingLoan = (loans || []).find(l =>
      l.asset_id === ast.id
      && ['active', 'borrowed', 'approved', 'overdue', 'returned'].includes(String(l.status).toLowerCase())
    );
    if (existingLoan) {
      setSelectedAssetForBast(null);
      setSelectedLoanForBast(existingLoan);
      return;
    }
    // Permanent assignment BAST uses the asset directly. Do not fabricate a
    // loan, borrower phone, due date, or approval record for this document.
    setSelectedLoanForBast(null);
    setSelectedAssetForBast(ast);
  };

  // 8. Create Ticket (SLA Engine Server-Side)
  const handleCreateTicket = async (data: {
    title: string;
    description: string;
    category: AssetCategoryType;
    priority: TicketPriority;
    related_asset_id?: string;
  }) => {
    try {
      const newTicket = await gabahApi.createTicket({
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        related_asset_id: data.related_asset_id,
        contract_id: linkedTicketContractId,
      });

      showToast(`Tiket ${newTicket.ticket_number} berhasil dibuat! Target SLA: ${newTicket.sla_hours} jam.`);
      setIsCreateTicketModalOpen(false);
      setPreselectedTicketAssetId(undefined);
      await refreshData();
    } catch (err: any) {
      showToast(err.message || 'Gagal membuat tiket', 'warning');
    }
  };

  // 9. Update Ticket Status
  const handleUpdateTicketStatus = async (ticketId: string, status: TicketStatus, notes?: string) => {
    try {
      const updated = await gabahApi.updateTicketStatus(ticketId, status, notes);
      showToast(`Tiket ${updated.ticket_number} diperbarui ke status: ${status}.`);
      await refreshData();
    } catch (err: any) {
      showToast(err.message || 'Gagal memperbarui status tiket', 'warning');
    }
  };

  const handleUpdateTicketAssignment = async (ticketId: string, assignedAgentId: string | null) => {
    const updated = await gabahApi.updateTicketAssignment(ticketId, assignedAgentId);
    showToast(assignedAgentId
      ? `Tiket ${updated.ticket_number} berhasil ditugaskan kepada ${updated.assigned_agent_name}.`
      : `Penugasan tiket ${updated.ticket_number} dilepas.`);
    await refreshData();
  };

  // 10b. Contract Management (separate domain)
  const handleCreateContract = async (payload: any) => {
    const created = await gabahApi.createContract(payload);
    showToast(`Kontrak ${created.contract_number} berhasil didaftarkan.`);
    await refreshData();
    return created;
  };

  const handleCreateLinkedTicket = (contract: Contract) => {
    setContractForLinkedTicket(contract);
    setLinkedTicketContractId(contract.id);
    setPreselectedTicketAssetId(undefined);
    setIsCreateTicketModalOpen(true);
  };

  // 10. Meeting Rooms Operations
  const handleCreateReservation = async (payload: any) => {
    try {
      const res = await gabahApi.createRoomReservation(payload);
      showToast(`Reservasi ${res.reservation_number} berhasil diajukan untuk ${res.room_name}!`);
      await refreshData();
      return res;
    } catch (err: any) {
      showToast(err.message || 'Gagal mengajukan reservasi', 'warning');
      throw err;
    }
  };

  const handleApproveReservation = async (id: string) => {
    const res = await gabahApi.approveRoomReservation(id);
    showToast(`Reservasi ${res.reservation_number} telah disetujui GA.`);
    await refreshData();
    return res;
  };

  const handleRejectReservation = async (id: string, reason: string) => {
    const res = await gabahApi.rejectRoomReservation(id, reason);
    showToast(`Reservasi ${res.reservation_number} ditolak.`, 'info');
    await refreshData();
    return res;
  };

  const handleCheckinReservation = async (id: string) => {
    const res = await gabahApi.checkinRoomReservation(id);
    showToast(`Check-in berhasil. Ruangan ${res.room_name} kini berstatus in use.`);
    await refreshData();
    return res;
  };

  const handleCheckoutReservation = async (id: string) => {
    const res = await gabahApi.checkoutRoomReservation(id);
    showToast(`Check-out selesai. Ruangan ${res.room_name} kembali tersedia.`);
    await refreshData();
    return res;
  };

  const handleCancelReservation = async (id: string) => {
    const res = await gabahApi.cancelRoomReservation(id);
    showToast(`Reservasi ${res.reservation_number} berhasil dibatalkan.`, 'info');
    await refreshData();
    return res;
  };

  const handleUpdateRoomStatus = async (roomId: string, status: 'available' | 'maintenance') => {
    const res = await gabahApi.updateMeetingRoom(roomId, { status });
    showToast(`Status ruangan ${res.name} diperbarui menjadi ${status}.`);
    await refreshData();
    return res;
  };

  const handleCreateVendor = async (payload: Partial<Vendor> & { name: string }) => {
    const created = await gabahApi.createVendor(payload);
    setVendors((prev) => [...prev, created]);
    showToast(`Vendor "${created.name}" berhasil ditambahkan.`);
  };

  const handleUpdateVendor = async (id: string, updates: Partial<Vendor>) => {
    const updated = await gabahApi.updateVendor(id, updates);
    setVendors((prev) => prev.map((v) => (v.id === id ? updated : v)));
    showToast(`Data vendor "${updated.name}" diperbarui.`);
  };

  const handleCreateKnowledgeArticle = async (payload: { title: string; category: string; content: string; tags: string[] }) => {
    const created = await gabahApi.createKnowledgeArticle({
      ...payload,
      category: payload.category as KnowledgeArticle['category'],
    });
    setKnowledgeBase((prev) => [...prev, created]);
    showToast(`Artikel "${created.title}" berhasil dipublikasikan.`);
  };

  const handleUpdateKnowledgeArticle = async (id: string, updates: Partial<KnowledgeArticle>) => {
    const updated = await gabahApi.updateKnowledgeArticle(id, {
      ...updates,
      category: typeof updates.category === 'string' ? (updates.category as KnowledgeArticle['category']) : updates.category,
    });
    setKnowledgeBase((prev) => prev.map((a) => (a.id === id ? updated : a)));
    showToast(`Artikel "${updated.title}" diperbarui.`);
  };

  // These API collections are already filtered by the backend's effective
  // permission + module-specific data scope. Do not apply a second, stale
  // role-name filter in the browser: a Karyawan may hold additional job roles.
  const pendingLoans = loans.filter(l => l.status === 'pending');
  const visibleTickets = currentUser ? tickets : [];
  const visibleAssets = currentUser ? assets : [];
  const visibleLoans = currentUser ? loans : [];
  const visibleMaintenanceSchedules = currentUser ? maintenanceSchedules : [];
  const visibleContracts = currentUser ? contracts : [];
  const urgentTickets = visibleTickets.filter(t => t.priority === 'urgent' && t.status !== 'resolved' && t.status !== 'closed');
  const openTickets = visibleTickets.filter(t => t.status === 'open' || t.status === 'in_progress');
  const pendingReservations = roomReservations.filter(r => r.status === 'pending_approval');

  if (viewMode === 'landing') {
    return (
      <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-emerald-600 selection:text-white">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3">
            <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold ${
              toastMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' :
              toastMessage.type === 'warning' ? 'bg-amber-50 text-amber-800 border-amber-300' :
              'bg-white text-slate-800 border-slate-300'
            }`}>
              {toastMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              {toastMessage.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
              {toastMessage.type === 'info' && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
              <span>{toastMessage.text}</span>
            </div>
          </div>
        )}
        <LandingPage onOpenLogin={() => setViewMode('login')} />
      </div>
    );
  }

  if (viewMode === 'login') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-600 selection:text-white">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3">
            <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold ${
              toastMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' :
              toastMessage.type === 'warning' ? 'bg-amber-50 text-amber-800 border-amber-300' :
              'bg-white text-slate-800 border-slate-300'
            }`}>
              {toastMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              {toastMessage.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
              {toastMessage.type === 'info' && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
              <span>{toastMessage.text}</span>
            </div>
          </div>
        )}
        <LoginPage
          initialEmail={loginEmail}
          onLoginSuccess={(u) => {
            sessionExpiredHandled.current = false;
            dataRefreshGeneration.current += 1;
            clearRoleScopedData();
            setCurrentUser(u);
            setCurrentTab('dashboard');
            setMeetingCategoryFilter('all');
            setViewMode('portal');
            showToast(`Berhasil masuk sebagai ${u.name} (${u.role_label || u.role})`, 'success');
            refreshData();
          }}
          onBackToLanding={() => setViewMode('landing')}
        />
      </div>
    );
  }

  // Session restore in flight (page reload with a stored token): never render
  // the portal shell without an authenticated user — every child reads
  // currentUser.role. Show a neutral loading screen until initAuth resolves.
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-10 h-10 rounded-full border-4 border-[#4ABDAC]/20 border-t-[#4ABDAC] animate-spin" />
          <span className="text-xs font-bold">Memulihkan sesi…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f8f5] text-slate-900 flex flex-col selection:bg-emerald-700 selection:text-white">
      
      {/* Toast Floating Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3">
          <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold ${
            toastMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' :
            toastMessage.type === 'warning' ? 'bg-amber-50 text-amber-800 border-amber-300' :
            'bg-white text-slate-800 border-slate-300'
          }`}>
            {toastMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            {toastMessage.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
            {toastMessage.type === 'info' && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Top Header Navbar with Account Menu & Scan Barcode */}
      <HeaderNavbar
        currentUser={currentUser}
        allUsers={allUsers}
        onSelectUser={handleSelectUser}
        onOpenScannerModal={() => setIsScannerModalOpen(true)}
        onOpenGlobalSearch={() => setIsGlobalSearchOpen(true)}
        onChangePassword={() => setIsChangePasswordOpen(true)}
        onLogout={async () => {
          // Logout must ALWAYS succeed locally: even if the server rejects the
          // call (stale session, server restarted, network error), the user
          // returns to the login page even if server-side revocation fails.
          try {
            await gabahApi.logout();
          } catch {
            /* server-side destroy best-effort */
          }
          dataRefreshGeneration.current += 1;
          clearRoleScopedData();
          setCurrentUser(null);
          setCurrentTab('dashboard');
          setMeetingCategoryFilter('all');
          setViewMode('login');
          showToast('Sesi selesai, berhasil logout.', 'info');
        }}
        pendingLoans={pendingLoans}
        urgentTickets={urgentTickets}
        roomReservations={roomReservations}
        onNavigateToLoans={() => navigateToTab('loans')}
        onNavigateToTickets={() => navigateToTab('tickets')}
        onNavigateToMeetingRooms={(category) => {
          if (category) {
            setMeetingCategoryFilter(category);
          }
          navigateToTab('meeting_rooms');
        }}
      />

      {/* App Shell: Sidebar + Main Content */}
      <div className="gabah-app-shell flex-1 flex w-full min-w-0 mx-auto">
        
        {/* Left Navigation Sidebar */}
        <Sidebar
          currentTab={activeTab || 'dashboard'}
          onTabChange={navigateToTab}
          pendingLoansCount={pendingLoans.length}
          openTicketsCount={openTickets.length}
          pendingReservationsCount={pendingReservations.length}
          documentationRequestsCount={roomReservations.filter(r => r.documentation_requested && !['cancelled', 'rejected'].includes(r.status)).length}
          itFacilitiesCount={roomReservations.filter(r => !['cancelled', 'rejected'].includes(r.status) && GabahService.getITFacilities(r).length > 0).length}
          gaRequestsCount={roomReservations.filter(r => !['cancelled', 'rejected'].includes(r.status) && (
            GabahService.getGAFacilities(r).length > 0 ||
            r.consumption_requested ||
            r.status === 'pending_approval'
          )).length}
          currentUserRole={currentUser.role}
          currentUserRoleKeys={currentUser.role_keys}
          currentUserPermissions={currentUser.permission_keys}
          currentUserIsSuperAdmin={currentUser.is_superadmin}
          activeModuleKeys={activeModuleKeys}
          onModulesChanged={refreshModuleStatuses}
          onOpenAdministration={() => {
            if (isSuperadminNavigationAllowed(currentUser.role, currentUser.is_superadmin, currentUser.permission_keys)) {
              setIsAdministrationModalOpen(true);
            }
          }}
        />

        {/* Main Content Pane */}
        <main className="gabah-main-content flex-1 p-4 sm:p-6 lg:p-8 min-w-0 overflow-y-auto bg-[#f4f8f5]">
          {dataLoadErrors.length > 0 && (
            <section role="alert" className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">Sebagian data belum berhasil dimuat</p>
                  <p className="mt-1">Sumber bermasalah: {dataLoadErrors.join(', ')}. Data yang gagal tidak dianggap kosong dan data contoh tidak akan ditampilkan sebagai pengganti.</p>
                </div>
                <button type="button" onClick={() => void refreshData()} disabled={isLoading} className="inline-flex items-center gap-2 rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50">
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  {isLoading ? 'Memuat ulang…' : 'Coba lagi'}
                </button>
              </div>
            </section>
          )}
          {activeTab === null && (
            <section role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
              <h2 className="font-bold">{moduleStatusLoadFailed ? 'Status modul tidak dapat diverifikasi' : activeModuleKeys === null ? 'Memuat status modul…' : 'Belum ada akses modul aktif'}</h2>
              <p className="mt-2">{moduleStatusLoadFailed
                ? 'Menu disembunyikan sementara karena status modul belum dapat dipastikan. Periksa koneksi server/database, lalu coba muat ulang status modul.'
                : activeModuleKeys === null
                  ? 'GABAH sedang memeriksa modul yang aktif untuk akun ini.'
                  : 'Akun ini belum memiliki permission baca pada modul yang aktif. Hubungi Superadmin untuk memeriksa assignment role dan hak akses.'}</p>
              {moduleStatusLoadFailed && <button type="button" onClick={() => void refreshModuleStatuses()} className="mt-4 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold hover:bg-amber-100">Coba lagi</button>}
            </section>
          )}
          {isLoading && (
            <div className="mb-4 flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
              Menyinkronkan data dengan authoritative backend...
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              assets={visibleAssets}
              loans={visibleLoans}
              tickets={visibleTickets}
              currentUser={currentUser}
              auditLogs={auditLogs}
              roomReservations={roomReservations}
              onNavigate={navigateToTab}
              onOpenNewLoanModal={() => setIsCreateLoanModalOpen(true)}
              onOpenNewTicketModal={handleOpenNewTicketModal}
              onOpenNewAssetModal={() => setIsCreateAssetModalOpen(true)}
            />
          )}

          {activeTab === 'my_assets' && (
            <MyAssetsView
              assets={visibleAssets}
              loans={visibleLoans}
              currentUser={currentUser}
              onSelectAsset={setSelectedAssetForDetail}
              onReportAsset={handleReportAssetTicket}
              onOpenNewLoanModal={() => setIsCreateLoanModalOpen(true)}
              onOpenNewTicketModal={handleOpenNewTicketModal}
              onReturnLoan={(loanId) => handleReturnLoan(loanId, 'good', 'Diajukan pengembalian oleh peminjam via Portal Aset Saya')}
            />
          )}

          {activeTab === 'meeting_rooms' && (
            <MeetingRoomsView
              rooms={meetingRooms}
              reservations={roomReservations}
              currentUser={currentUser}
              onCreateReservation={handleCreateReservation}
              onApproveReservation={handleApproveReservation}
              onRejectReservation={handleRejectReservation}
              onCheckinReservation={handleCheckinReservation}
              onCheckoutReservation={handleCheckoutReservation}
              onCancelReservation={handleCancelReservation}
              onUpdateRoomStatus={handleUpdateRoomStatus}
              onRefresh={refreshData}
              initialCategoryFilter={meetingCategoryFilter}
            />
          )}

          {activeTab === 'assets' && (
            <AssetsView
              assets={visibleAssets}
              currentUser={currentUser}
              onSelectAsset={setSelectedAssetForDetail}
              onEditAsset={setSelectedAssetForEdit}
              onOpenQrModal={setSelectedAssetForQr}
              onOpenScannerModal={() => setIsScannerModalOpen(true)}
              onOpenNewAssetModal={() => setIsCreateAssetModalOpen(true)}
              onLoanAsset={(ast) => {
                setSelectedAssetForDetail(ast);
                setIsCreateLoanModalOpen(true);
              }}
              onReportAsset={handleReportAssetTicket}
              onOpenImportModal={() => setIsAssetImportOpen(true)}
            />
          )}

          {activeTab === 'maintenance' && (
            <MaintenanceView
              schedules={visibleMaintenanceSchedules}
              assets={visibleAssets}
              currentUser={currentUser}
              onOpenAssetDetail={setSelectedAssetForDetail}
              showToast={showToast}
              onUpdateScheduleStatus={(id, st) => {
                (async () => {
                  try {
                    const updated = await gabahApi.updateMaintenance(id, { status: st });
                    setMaintenanceSchedules(prev => prev.map(s => s.id === id ? { ...s, ...updated } : s));
                    showToast(`Status pemeliharaan tersimpan di server: ${updated.status}.`, 'success');
                  } catch (err: any) {
                    showToast(err?.message || 'Gagal memperbarui status pemeliharaan di server.', 'warning');
                  }
                })();
              }}
              onAddSchedule={(newSch) => {
                (async () => {
                  try {
                    const created = await gabahApi.createMaintenance(newSch);
                    setMaintenanceSchedules(prev => [created, ...prev.filter(s => s.id !== created.id)]);
                    showToast(`Jadwal servis ${created.schedule_code} tersimpan di server.`, 'success');
                  } catch (err: any) {
                    showToast(err?.message || 'Gagal menyimpan jadwal servis ke server.', 'warning');
                  }
                })();
              }}
            />
          )}

          {activeTab === 'loans' && (
            <LoansView
              loans={visibleLoans}
              assets={visibleAssets}
              currentUser={currentUser}
              onOpenNewLoanModal={() => setIsCreateLoanModalOpen(true)}
              onApproveLoan={handleApproveLoan}
              onRejectLoan={handleRejectLoan}
              onHandoverLoan={handleHandoverLoan}
              onReturnLoan={handleReturnLoan}
              onOpenBast={setSelectedLoanForBast}
            />
          )}

          {activeTab === 'tickets' && (
            <TicketsView
              tickets={visibleTickets}
              assets={visibleAssets}
              currentUser={currentUser}
              onOpenNewTicketModal={handleOpenNewTicketModal}
              onUpdateTicketStatus={handleUpdateTicketStatus}
              onUpdateTicketAssignment={handleUpdateTicketAssignment}
            />
          )}

          {activeTab === 'licenses' && (
            <LicensesView
              assets={visibleAssets}
              currentUser={currentUser}
              onSelectAsset={setSelectedAssetForDetail}
              onOpenNewAssetModal={() => setIsCreateAssetModalOpen(true)}
            />
          )}

          {activeTab === 'vendors' && (
            <VendorsView
              vendors={vendors}
              currentUser={currentUser}
              onCreateVendor={handleCreateVendor}
              onUpdateVendor={handleUpdateVendor}
            />
          )}

          {activeTab === 'knowledge' && (
            <KnowledgeBaseView
              articles={knowledgeBase}
              currentUser={currentUser}
              onCreateArticle={handleCreateKnowledgeArticle}
              onUpdateArticle={handleUpdateKnowledgeArticle}
              onOpenArticle={(id) => {
                gabahApi.viewKnowledgeArticle(id).then(updated => {
                  setKnowledgeBase(prev => prev.map(a => a.id === id ? { ...a, view_count: updated.view_count } : a));
                }).catch(() => { /* view counter is best-effort */ });
              }}
              onVote={(id) => {
                gabahApi.voteKnowledgeArticle(id).then(updated => {
                  setKnowledgeBase(prev => prev.map(a => a.id === id ? { ...a, helpful_votes: updated.helpful_votes } : a));
                }).catch(() => showToast('Gagal mengirim vote ke server.', 'warning'));
              }}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              assets={visibleAssets}
              loans={visibleLoans}
              tickets={visibleTickets}
              auditLogs={auditLogs}
              maintenanceSchedules={visibleMaintenanceSchedules}
            />
          )}

          {activeTab === 'contracts' && (
            <ContractsView
              contracts={visibleContracts}
              currentUser={currentUser}
              onRefresh={refreshData}
              showToast={showToast}
              onCreateContract={() => setIsCreateContractModalOpen(true)}
              onCreateLinkedTicket={handleCreateLinkedTicket}
            />
          )}
        </main>
      </div>

      {/* Modal Dialogs */}
      <CreateAssetModal
        isOpen={isCreateAssetModalOpen}
        onClose={() => setIsCreateAssetModalOpen(false)}
        existingAssets={assets}
        onCreateAsset={handleCreateAsset}
      />

      <CreateLoanModal
        isOpen={isCreateLoanModalOpen}
        onClose={() => setIsCreateLoanModalOpen(false)}
        assets={visibleAssets}
        existingLoans={visibleLoans}
        currentUser={currentUser}
        preselectedAssetId={selectedAssetForDetail?.id}
        onRequestLoan={handleRequestLoan}
      />

      <CreateTicketModal
        isOpen={isCreateTicketModalOpen}
        onClose={() => {
          setIsCreateTicketModalOpen(false);
          setPreselectedTicketAssetId(undefined);
          setContractForLinkedTicket(null);
          setLinkedTicketContractId(undefined);
        }}
        assets={visibleAssets}
        loans={visibleLoans}
        currentUser={currentUser}
        preselectedAssetId={preselectedTicketAssetId}
        linkedContract={contractForLinkedTicket}
        onCreateTicket={handleCreateTicket}
      />

      <CreateContractModal
        isOpen={isCreateContractModalOpen}
        onClose={() => setIsCreateContractModalOpen(false)}
        users={allUsers}
        currentUser={currentUser}
        onCreate={handleCreateContract}
      />

      <AssetDetailModal
        asset={selectedAssetForDetail}
        onClose={() => setSelectedAssetForDetail(null)}
        onOpenQrModal={setSelectedAssetForQr}
        onOpenBastModal={handleGenerateBastForAsset}
        assetLoans={(visibleLoans || []).filter(l => l.asset_id === selectedAssetForDetail?.id)}
        assetTickets={(visibleTickets || []).filter(t => t.related_asset_id === selectedAssetForDetail?.id)}
        assetMovements={(movements || []).filter(m => m.asset_id === selectedAssetForDetail?.id)}
        onEditThisAsset={(ast) => {
          setSelectedAssetForEdit(ast);
        }}
        onLoanThisAsset={(ast) => {
          setSelectedAssetForDetail(ast);
          setIsCreateLoanModalOpen(true);
        }}
        onReportThisAsset={(ast) => {
          handleReportAssetTicket(ast);
        }}
        onUpdateAsset={handleUpdateAsset}
        currentUser={currentUser}
        allAssets={visibleAssets}
      />

      <EditAssetModal
        asset={selectedAssetForEdit}
        isOpen={!!selectedAssetForEdit}
        onClose={() => setSelectedAssetForEdit(null)}
        currentUser={currentUser}
        allUsers={allUsers}
        allAssets={visibleAssets}
        onSaveAsset={async (assetId, updates, assignUserId, assignReason) => {
          try {
            if (updates && Object.keys(updates).length > 0) {
              await gabahApi.updateAsset(assetId, updates);
            }
            if (assignUserId !== undefined) {
              await gabahApi.assignAsset(assetId, assignUserId, assignReason || 'Penugasan aset karyawan');
            }
            await refreshData();
            showToast(assignUserId ? 'Aset berhasil ditugaskan ke pegawai!' : 'Perubahan aset berhasil disimpan!');
            if (selectedAssetForDetail?.id === assetId) {
              const all = await gabahApi.getAssets();
              const updated = all.find(a => a.id === assetId);
              if (updated) setSelectedAssetForDetail(updated);
            }
          } catch (err: any) {
            showToast(`Gagal menyimpan: ${err.message}`, 'warning');
            throw err;
          }
        }}
        onSaved={async (saved) => {
          if (selectedAssetForDetail?.id === saved.id) {
            setSelectedAssetForDetail(saved);
          }
          await refreshData();
          showToast(`Aset ${saved.asset_number} berhasil diperbarui & disimpan!`);
        }}
        onOpenBastModal={(asset) => {
          handleGenerateBastForAsset(asset);
        }}
        users={allUsers}
      />

      <QRCodeModal
        asset={selectedAssetForQr}
        onClose={() => setSelectedAssetForQr(null)}
      />

      <QRScannerModal
        isOpen={isScannerModalOpen}
        onClose={() => setIsScannerModalOpen(false)}
        assets={visibleAssets}
        onSelectAsset={(ast) => {
          setSelectedAssetForDetail(ast);
          setIsScannerModalOpen(false);
        }}
      />

      <BastDocumentModal
        isOpen={!!selectedLoanForBast || !!selectedAssetForBast}
        onClose={() => {
          setSelectedLoanForBast(null);
          setSelectedAssetForBast(null);
        }}
        loan={selectedLoanForBast}
        asset={selectedAssetForBast || ((visibleAssets || []).find(a => a.id === selectedLoanForBast?.asset_id) || null)}
        currentUser={currentUser}
      />

      <AdministrationModal
        isOpen={isAdministrationModalOpen && isSuperadminNavigationAllowed(currentUser?.role, currentUser?.is_superadmin, currentUser?.permission_keys)}
        onClose={() => setIsAdministrationModalOpen(false)}
        users={allUsers}
        auditLogs={auditLogs}
        assets={assets}
        loans={loans}
        tickets={tickets}
        currentUser={currentUser}
        activeRole={currentUser.role}
        onUpdateUser={(updated) => {
          setAllUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
          if (currentUser.id === updated.id) {
            setCurrentUser(prev => ({ ...prev, ...updated }));
          }
        }}
        onCreateUser={(newUser) => setAllUsers(prev => [newUser, ...prev])}
        onDeleteUser={(userId) => setAllUsers(prev => prev.filter(u => u.id !== userId))}
        showToast={showToast}
        onRefreshData={refreshData}
        onModulesChanged={refreshModuleStatuses}
      />

      <ChangePasswordModal
        open={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        onSuccess={(msg) => showToast(msg, 'success')}
      />

      <AssetImportModal
        open={isAssetImportOpen}
        onClose={() => setIsAssetImportOpen(false)}
        onImported={refreshData}
      />

      <GlobalSearchModal
        isOpen={isGlobalSearchOpen}
        onClose={() => setIsGlobalSearchOpen(false)}
        assets={isNavTabAllowedForRole(currentUser.role, 'assets', currentUser.permission_keys) || isNavTabAllowedForRole(currentUser.role, 'my_assets', currentUser.permission_keys) ? visibleAssets : []}
        loans={isNavTabAllowedForRole(currentUser.role, 'loans', currentUser.permission_keys) ? visibleLoans : []}
        tickets={isNavTabAllowedForRole(currentUser.role, 'tickets', currentUser.permission_keys) ? visibleTickets : []}
        onSelectAsset={(ast) => {
          if (!isNavTabAllowedForRole(currentUser.role, 'assets', currentUser.permission_keys) && !isNavTabAllowedForRole(currentUser.role, 'my_assets', currentUser.permission_keys)) {
            showToast('Akses pencarian aset tidak tersedia untuk peran Anda.', 'warning');
            return;
          }
          setSelectedAssetForDetail(ast);
          navigateToTab(isNavTabAllowedForRole(currentUser.role, 'assets', currentUser.permission_keys) ? 'assets' : 'my_assets');
        }}
        onSelectLoan={(_loan) => {
          navigateToTab('loans');
        }}
        onSelectTicket={(_ticket) => {
          navigateToTab('tickets');
        }}
      />
    </div>
  );
}
