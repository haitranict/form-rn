"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.SFormResult = SFormResult;
var _react = _interopRequireWildcard(require("react"));
var _reactNative = require("react-native");
var _moment = _interopRequireDefault(require("moment"));
var _useSFormState = require("./hooks/useSFormState");
var _useSFormHandlers = require("./hooks/useSFormHandlers");
var _useSFormValidation = require("./hooks/useSFormValidation");
var _useSFormApi = require("./hooks/useSFormApi");
var _QuestionItem = require("./components/QuestionItem");
var _FormBanner = require("./components/FormBanner");
var _FormTitle = require("./components/FormTitle");
var _FormUserInfo = require("./components/FormUserInfo");
var _FormExpired = require("./components/FormExpired");
var _FormSuccess = require("./components/FormSuccess");
var _StepNavigation = require("./components/StepNavigation");
var _FormIntro = require("./components/FormIntro");
var _FormTimer = require("./components/FormTimer");
var _formCache = require("./utils/formCache");
var _bannerUtils = require("./utils/bannerUtils");
var _data = require("../data");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
// Địa phương 2 cấp mặc định (Tỉnh/Thành phố → Phường/Xã)
const defaultDvhc2025Data = _data.dvhc2025Data?.data || [];

// ============================================================
// Props
// ============================================================

// ============================================================
// Main Component
// ============================================================

function SFormResult({
  formId,
  apiConfig,
  formKey,
  shopId,
  onSubmitSuccess,
  onSubmitError,
  mode = 'fill',
  dataInput,
  onCameraCapture,
  onPickImageFromGallery,
  onCaptureImageFromCamera,
  onRecordAudio,
  onPickAudioFromFiles,
  filesBasePath,
  dvhc2025,
  displayMode = 'all',
  onGetLatestToken,
  locked,
  fallbackBanner,
  style
}) {
  const [currentStep, setCurrentStep] = _react.default.useState(0);
  const [showIntro, setShowIntro] = _react.default.useState(mode === 'fill'); // Show intro for fill mode
  const [startTime, setStartTime] = _react.default.useState(null);

  // Ưu tiên dùng formKey nếu có, ko thì dùng formId
  const queryKey = formKey || formId;

  // Đồng bộ apiConfig.baseUrl vào bannerUtils
  if (apiConfig?.baseUrl) {
    (0, _bannerUtils.setDefaultBaseUrl)(apiConfig.baseUrl);
  }

  // Lấy metadata được cache từ SFormList (nếu có)
  const cachedItem = (0, _formCache.getCachedFormItem)(queryKey) || (0, _formCache.getCachedFormItem)(formKey) || (0, _formCache.getCachedFormItem)(formId);

  // Banner dự phòng: ưu tiên fallbackBanner từ props, nếu không thì lấy từ cachedItem
  const effectiveFallbackBanner = fallbackBanner || cachedItem?.banner || null;
  const {
    state,
    setLoading,
    setExpired,
    setSended,
    setIsSubmitting,
    initForm,
    updateFormData,
    setShops,
    setSelectedEmployee,
    setSelectedShop,
    addCameraImage,
    deleteCameraImage,
    deleteUploadedImage
  } = (0, _useSFormState.useSFormState)();

  // Base URL: ưu tiên webUrl từ formData -> apiConfig.baseUrl -> getDefaultBaseUrl()
  const resolvedBaseUrl = state.formData?.webUrl && state.formData.webUrl.trim() || apiConfig?.baseUrl || (0, _bannerUtils.getDefaultBaseUrl)() || undefined;

  // ---- Locked: > 0 → không cho làm, chỉ xem lại ----
  const isLocked = _react.default.useMemo(() => {
    const fd = state.formData;
    const candidates = [locked,
    // from props
    fd?.Locked, fd?.locked, fd?.isLocked, fd?.IsLocked, fd?.isLock, fd?.IsLock, fd?.lock, fd?.Lock, cachedItem?.locked, cachedItem?.Locked, cachedItem?.isLocked, cachedItem?.IsLocked, cachedItem?.lock, cachedItem?.Lock];
    for (const c of candidates) {
      if (c === true) return true;
      if (typeof c === 'number' && c > 0) return true;
      if (typeof c === 'string') {
        const lower = c.trim().toLowerCase();
        if (lower === 'true' || lower === 'yes' || lower === 'locked') return true;
        const n = Number(lower);
        if (!isNaN(n) && n > 0) return true;
      }
    }
    return false;
  }, [state.formData, locked, cachedItem]);

  // ---- Done: > 0 → đã làm rồi ----
  const isDone = _react.default.useMemo(() => {
    const fd = state.formData;
    const candidates = [fd?.Done, fd?.done, fd?.isDone, fd?.IsDone, cachedItem?.done, cachedItem?.Done, cachedItem?.isDone, cachedItem?.IsDone];
    for (const c of candidates) {
      if (c === true) return true;
      if (typeof c === 'number' && c > 0) return true;
      if (typeof c === 'string') {
        const lower = c.trim().toLowerCase();
        if (lower === 'true' || lower === 'yes' || lower === 'done') return true;
        const n = Number(lower);
        if (!isNaN(n) && n > 0) return true;
      }
    }
    return false;
  }, [state.formData, cachedItem]);

  // ---- Handlers (handleOnChange) ----
  const {
    handleOnChange: rawHandleOnChange
  } = (0, _useSFormHandlers.useSFormHandlers)({
    formData: state.formData,
    checkList: state.checkList,
    onUpdate: updateFormData
  });

  // Chặn mọi thay đổi khi form bị khoá
  const handleOnChange = (0, _react.useCallback)((...args) => {
    if (isLocked) return;
    rawHandleOnChange(...args);
  }, [isLocked, rawHandleOnChange]);

  // ---- Error toast (dùng Alert trên RN) ----
  const showError = (0, _react.useCallback)(msg => {
    _reactNative.Alert.alert('Thông báo lỗi', msg);
    onSubmitError?.(msg);
  }, [onSubmitError]);
  const showSuccess = (0, _react.useCallback)(msg => {
    _reactNative.Alert.alert('Thành công', msg);
  }, []);

  // ---- Validation ----
  const {
    validate
  } = (0, _useSFormValidation.useSFormValidation)({
    formData: state.formData,
    checkList: state.checkList,
    selectedEmployee: state.selectedEmployee,
    selectedShop: state.selectedShop,
    imageQuestion: state.imageQuestion,
    onError: showError,
    shopId
  });

  // ============================================================
  // componentDidMount - Load form data
  // ============================================================
  (0, _react.useEffect)(() => {
    if (mode === 'view' && dataInput) {
      const questions = JSON.parse(dataInput.formData);
      const checkList = questions.map(q => ({
        questionId: q.questionId,
        isShow: true,
        isEnd: q.isEnd
      }));
      updateFormData(dataInput, checkList);
      setLoading(false);
      return;
    }

    // Fill mode: load từ API
    (0, _useSFormApi.apiGetFormById)(apiConfig, queryKey, shopId || 0).then(result => {
      console.log('SFormResult - GetById result:', result);

      // Check if API returned error data (id=0 means error)
      if (result.id === 0) {
        showError(result.title || 'Không thể tải form');
        setLoading(false);
        return;
      }

      // Kiểm tra form hết hạn
      if (result.toDate !== null) {
        const today = parseInt((0, _moment.default)(new Date()).format('YYYYMMDD'), 10);
        if (result.toDate < today) {
          setExpired();
          return;
        }
      }

      // API không trả về employees trong response này
      // Employees list sẽ là empty array
      const employees = [];
      initForm(result, employees, []);

      // Load shops: chỉ load khi KHÔNG có shopId từ props và form có cấu hình useshop / usedStores
      const hasPropShopId = typeof shopId === 'number' && shopId > 0;
      const isUseShop = Boolean(result.usedStores ?? result.useshop ?? result.useShop);
      if (!hasPropShopId && isUseShop) {
        const empId = result.createBy && result.createBy > 0 ? result.createBy : 0;
        (0, _useSFormApi.apiGetShops)(apiConfig, {
          accountId: result.accountId,
          employeeId: empId
        }).then(shops => setShops(shops)).catch(() => {/* ignore */});
      }
    }).catch(err => {
      console.error('SFormResult - Load form error:', err);
      const errorMsg = err?.message || 'Không thể tải form. Vui lòng thử lại.';
      showError(errorMsg);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  // ============================================================
  // Auto-select shop nếu shopId được truyền từ list
  // ============================================================
  (0, _react.useEffect)(() => {
    if (shopId && state.shops.length > 0 && !state.selectedShop) {
      const shop = state.shops.find(s => s.shopId === shopId);
      if (shop) {
        setSelectedShop(shop);
      }
    }
  }, [shopId, state.shops, state.selectedShop, setSelectedShop]);

  // ============================================================
  // handleOnChangeEmployee
  // ============================================================
  const handleSelectEmployee = (0, _react.useCallback)(employee => {
    setSelectedEmployee(employee);
    const hasPropShopId = typeof shopId === 'number' && shopId > 0;
    const isUseShop = Boolean(state.formData?.usedStores ?? state.formData?.useshop ?? state.formData?.useShop);
    if (!hasPropShopId && isUseShop && employee.Id > 0 && state.formData) {
      (0, _useSFormApi.apiGetShops)(apiConfig, {
        accountId: state.formData.accountId,
        employeeId: employee.Id
      }).then(shops => setShops(shops)).catch(() => {/* ignore */});
    }
  }, [apiConfig, setSelectedEmployee, setShops, state.formData, shopId]);

  // ============================================================
  // Helper: Normalize Upload URL
  // Fix URL thiếu dấu / giữa uploaded và thư mục ngày
  // Từ: https://xxx.com/uploaded20260417/file.jpg
  // Thành: https://xxx.com/uploaded/20260417/file.jpg
  // ============================================================
  const normalizeUploadUrl = (0, _react.useCallback)(url => {
    // Pattern: /uploadedYYYYMMDD/ → /uploaded/YYYYMMDD/
    const match = url.match(/\/uploaded(\d{8})\//);
    if (match) {
      const fixed = url.replace(/\/uploaded(\d{8})\//, '/uploaded/$1/');
      if (fixed !== url) {
        console.log('[URL Fix]', url, '→', fixed);
      }
      return fixed;
    }
    return url;
  }, []);

  // ============================================================
  // Upload Images
  // ============================================================
  const handleUploadImages = (0, _react.useCallback)(async (files, question) => {
    if (files.length === 0) return;
    try {
      const results = await (0, _useSFormApi.apiUploadImages)(apiConfig, files);
      const urls = results.filter(r => r.message === 'Successful').map(r => normalizeUploadUrl(r.fileUrl));
      if (urls.length > 0) {
        handleOnChange(question, JSON.stringify(urls));
      }
    } catch {
      showError('Upload ảnh thất bại. Vui lòng thử lại.');
    }
  }, [apiConfig, handleOnChange, showError, normalizeUploadUrl]);

  // ============================================================
  // Upload Audio
  // ============================================================
  const handleUploadAudio = (0, _react.useCallback)(async (files, question) => {
    if (files.length === 0) return;
    try {
      const results = await (0, _useSFormApi.apiUploadAudio)(apiConfig, files);
      const urls = results.filter(r => r.message === 'Successful').map(r => normalizeUploadUrl(r.fileUrl));
      if (urls.length > 0) {
        handleOnChange(question, JSON.stringify(urls));
      }
    } catch {
      showError('Upload audio thất bại. Vui lòng thử lại.');
    }
  }, [apiConfig, handleOnChange, showError, normalizeUploadUrl]);

  // ============================================================
  // Camera - Inject từ parent hoặc fallback
  // ============================================================
  const handleCapture = (0, _react.useCallback)(question => {
    if (onCameraCapture) {
      // Dùng camera handler từ parent app (đã có sẵn camera)
      onCameraCapture(question.questionId, imageUri => {
        addCameraImage(question.questionId, imageUri);
      });
    } else {
      // Fallback: hướng dẫn setup camera
      _reactNative.Alert.alert('Camera chưa được cấu hình', 'Vui lòng truyền prop "onCameraCapture" vào component SFormResult để sử dụng camera có sẵn trong app của bạn.\n\nVí dụ:\n<SFormResult\n  onCameraCapture={(qId, callback) => {\n    // Dùng camera của bạn\n    launchCamera({...}, (res) => {\n      callback(res.uri);\n    });\n  }}\n/>');
    }
  }, [addCameraImage, onCameraCapture]);

  // ============================================================
  // Image Handlers - Gallery & Camera
  // ============================================================
  const handlePickImageFromGallery = (0, _react.useCallback)(question => {
    if (onPickImageFromGallery) {
      onPickImageFromGallery(question.questionId, imageUri => {
        const uris = Array.isArray(imageUri) ? imageUri : [imageUri];
        const normalizedUris = uris.filter(Boolean).map(u => normalizeUploadUrl(u));
        if (normalizedUris.length === 0) return;
        console.log('[handlePickImageFromGallery] Received images:', normalizedUris);
        handleOnChange(question, JSON.stringify(normalizedUris));
      });
    }
  }, [onPickImageFromGallery, handleOnChange, normalizeUploadUrl]);
  const handleCaptureImageFromCamera = (0, _react.useCallback)(question => {
    if (onCaptureImageFromCamera) {
      onCaptureImageFromCamera(question.questionId, imageUri => {
        const uris = Array.isArray(imageUri) ? imageUri : [imageUri];
        const normalizedUris = uris.filter(Boolean).map(u => normalizeUploadUrl(u));
        if (normalizedUris.length === 0) return;
        console.log('[handleCaptureImageFromCamera] Received images:', normalizedUris);
        handleOnChange(question, JSON.stringify(normalizedUris));
      });
    }
  }, [onCaptureImageFromCamera, handleOnChange, normalizeUploadUrl]);

  // ============================================================
  // Audio Handlers - Record & File Picker
  // ============================================================
  const handleRecordAudio = (0, _react.useCallback)(question => {
    if (onRecordAudio) {
      onRecordAudio(question.questionId, audioUri => {
        console.log(`[handleRecordAudio] Received new audio: "${audioUri}"`);
        const normalizedUri = normalizeUploadUrl(audioUri);
        handleOnChange(question, JSON.stringify([normalizedUri]));
      });
    }
  }, [onRecordAudio, handleOnChange, normalizeUploadUrl]);
  const handlePickAudioFromFiles = (0, _react.useCallback)(question => {
    if (onPickAudioFromFiles) {
      onPickAudioFromFiles(question.questionId, audioUri => {
        console.log(`[handlePickAudioFromFiles] Received new audio: "${audioUri}"`);
        const normalizedUri = normalizeUploadUrl(audioUri);
        handleOnChange(question, JSON.stringify([normalizedUri]));
      });
    }
  }, [onPickAudioFromFiles, handleOnChange, normalizeUploadUrl]);

  // ============================================================
  // handleOnSubmit
  // ============================================================
  const handleSubmit = (0, _react.useCallback)(async () => {
    if (!state.formData) return;
    if (isLocked) {
      _reactNative.Alert.alert('Thông báo', 'Khảo sát đã bị khoá, không thể gửi.');
      return;
    }
    const {
      isValid,
      payload
    } = validate();
    if (!isValid || !payload) return;
    setIsSubmitting(true);
    try {
      // Get latest token before submitting (avoid token expiration)
      let currentApiConfig = apiConfig;
      if (onGetLatestToken) {
        const latestToken = await onGetLatestToken();
        console.log('[Submit] Refreshed token before submit');
        currentApiConfig = {
          ...apiConfig,
          token: latestToken
        };
      }

      // Chuẩn hóa metadata ảnh (bổ sung prefix /uploaded/ nếu chưa có) & upload audio local trước khi gửi
      try {
        const parsedQuestions = JSON.parse(payload.spiralData || '[]');
        let hasSpiralDataUpdated = false;
        for (const q of parsedQuestions) {
          const ans = q.anwserItem?.[0];
          if (!ans) continue;

          // Địa chỉ 2 cấp: đảm bảo bản kết quả lưu không còn id === 3 (Quận/Huyện)
          if (ans.anwserType === 11 && q.anwserItem.some(a => a.id === 3)) {
            q.anwserItem = q.anwserItem.filter(a => a.id !== 3);
            hasSpiralDataUpdated = true;
          }
          if (!ans.anwserValue) continue;

          // Ảnh / Camera: bổ sung prefix /uploaded/ vào metadata khi đẩy lên hệ thống
          if (ans.anwserType === 7 || ans.anwserType === 8) {
            let imgUrls = [];
            try {
              const parsed = JSON.parse(ans.anwserValue);
              if (Array.isArray(parsed)) imgUrls = parsed;
            } catch {
              continue;
            }
            let imgChanged = false;
            const normalizedImgUrls = imgUrls.map(uri => {
              if (typeof uri !== 'string' || !uri || uri.startsWith('http://') || uri.startsWith('https://') || uri.startsWith('data:')) {
                return uri;
              }
              const cleaned = uri.replace(/^file:\/\//i, '').replace(/^content:\/\//i, '').replace(/^\/+/, '');
              const withUploaded = cleaned.toLowerCase().startsWith('uploaded/') ? `/${cleaned}` : `/uploaded/${cleaned}`;
              const fixed = normalizeUploadUrl(withUploaded);
              if (fixed !== uri) {
                imgChanged = true;
              }
              return fixed;
            });
            if (imgChanged) {
              ans.anwserValue = JSON.stringify(normalizedImgUrls);
              hasSpiralDataUpdated = true;
            }
            continue;
          }
          if (ans.anwserType !== 16) continue;
          let urls = [];
          try {
            const parsed = JSON.parse(ans.anwserValue);
            if (Array.isArray(parsed)) urls = parsed;
          } catch {
            continue;
          }
          const nextUrls = [];
          let audioChanged = false;
          for (const uri of urls) {
            const isLocal = typeof uri === 'string' && (uri.startsWith('file://') || uri.startsWith('content://') || uri.startsWith('/') && !uri.startsWith('/uploaded'));
            if (!isLocal) {
              nextUrls.push(uri);
              continue;
            }
            const cleanName = uri.split('?')[0].split('/').pop() || `audio_${Date.now()}.m4a`;
            const ext = cleanName.split('.').pop()?.toLowerCase() || 'm4a';
            const mimeMap = {
              m4a: 'audio/m4a',
              mp4: 'audio/mp4',
              mp3: 'audio/mpeg',
              wav: 'audio/wav',
              aac: 'audio/aac'
            };
            const uploadRes = await (0, _useSFormApi.apiUploadAudio)(currentApiConfig, [{
              uri,
              name: cleanName,
              type: mimeMap[ext] || 'audio/m4a'
            }]);
            const uploaded = uploadRes?.find(r => r.message === 'Successful' && r.fileUrl);
            if (!uploaded?.fileUrl) {
              throw new Error('Upload file âm thanh thất bại');
            }
            nextUrls.push(normalizeUploadUrl(uploaded.fileUrl));
            audioChanged = true;
          }
          if (audioChanged) {
            ans.anwserValue = JSON.stringify(nextUrls);
            hasSpiralDataUpdated = true;
          }
        }
        if (hasSpiralDataUpdated) {
          payload.spiralData = JSON.stringify(parsedQuestions);
        }
      } catch (audioErr) {
        console.error('Upload audio before submit error:', audioErr);
        showError(audioErr?.message || 'Upload file âm thanh thất bại. Vui lòng thử lại.');
        return;
      }
      const response = await (0, _useSFormApi.apiInsertResult)(currentApiConfig, payload);
      console.log('Submit response:', JSON.stringify(response, null, 2));
      if (response.statusId === 200) {
        // Success - data có thể null, dùng formData.id làm resultId
        const resultId = state.formData?.id || 0;
        setSended(resultId);
        showSuccess(response.messager);
        onSubmitSuccess?.(resultId, queryKey);
      } else {
        console.log('Submit failed - statusId:', response.statusId);
        showError(response.messager || 'Gửi thất bại');
      }
    } catch (error) {
      console.error('Submit error:', error);
      showError('Lỗi kết nối. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  }, [apiConfig, isLocked, onGetLatestToken, onSubmitSuccess, queryKey, setIsSubmitting, setSended, showError, showSuccess, state.formData, validate]);

  // ============================================================
  // Parse questions + filter visible (must be before early returns to satisfy hooks rules)
  // ============================================================
  const {
    visibleQuestions,
    questionsToDisplay,
    isStepMode,
    totalSteps,
    isFirstStep,
    isLastStep
  } = _react.default.useMemo(() => {
    let questions = [];
    try {
      if (state.formData?.formData) {
        questions = JSON.parse(state.formData.formData);
      }
    } catch {/* ignore */}

    // Tìm questionEnd (câu isEnd đầu tiên đang hiện)
    let questionEndId = 9999;
    for (const cl of state.checkList) {
      if (cl.isEnd && cl.isShow) {
        questionEndId = cl.questionId;
        break;
      }
    }
    const visible = questions.filter(q => {
      const cl = state.checkList.find(c => c.questionId === q.questionId);
      if (!cl?.isShow) return false;
      if (q.questionId > questionEndId) return false;
      if (q.anwserItem.length === 0) return false;
      return true;
    });
    const isStep = displayMode === 'step';
    const display = isStep ? [visible[currentStep]].filter(Boolean) : visible;
    const total = visible.length;
    const isFirst = currentStep === 0;
    const isLast = currentStep === total - 1;
    return {
      visibleQuestions: visible,
      questionsToDisplay: display,
      isStepMode: isStep,
      totalSteps: total,
      isFirstStep: isFirst,
      isLastStep: isLast
    };
  }, [state.formData, state.checkList, displayMode, currentStep]);

  // Validate current question before allowing next
  const canGoNext = _react.default.useMemo(() => {
    if (!isStepMode) return true;
    if (isLocked) return true; // Xem lại: cho chuyển câu tự do
    const currentQ = visibleQuestions[currentStep];
    if (!currentQ || !currentQ.required) return true;
    const ansType = currentQ.anwserItem[0]?.anwserType;

    // Check based on answer type
    switch (ansType) {
      case 1: // Text
      case 2: // Textarea
      case 12:
        // Dropdown
        return !!currentQ.anwserItem[0]?.anwserValue;
      case 13:
        // MultiSelect
        try {
          const multiValue = currentQ.anwserItem[0]?.anwserValue;
          if (!multiValue) return false;
          const arr = JSON.parse(multiValue);
          return Array.isArray(arr) && arr.length > 0;
        } catch {
          return false;
        }
      case 3:
        // Number
        const numValue = currentQ.anwserItem[0]?.anwserValue;
        return numValue !== null && numValue !== undefined && numValue !== '';
      case 4: // Checkbox
      case 5:
        // Radio
        const hasChecked = currentQ.anwserItem.some(a => String(a.anwserValue) === 'true');
        if (!hasChecked) return false;

        // If "Other" option (id=99) is selected, must have ortherValue
        const otherAnswer = currentQ.anwserItem.find(a => a.id === 99 && String(a.anwserValue) === 'true');
        if (otherAnswer) {
          return !!otherAnswer.ortherValue && otherAnswer.ortherValue.trim() !== '';
        }
        return true;
      case 6:
        // Date
        return !!currentQ.anwserItem[0]?.anwserValue;
      case 7:
        // Image upload
        try {
          const uploadedStr = currentQ.anwserItem[0]?.anwserValue;
          if (!uploadedStr) return false;
          const uploaded = JSON.parse(uploadedStr);
          return Array.isArray(uploaded) && uploaded.length > 0;
        } catch {
          return false;
        }
      case 8:
        // Camera
        // Check both uploaded images and pending camera images
        const cameraImgs = state.imageQuestion.filter(img => img.questionId === currentQ.questionId);
        if (cameraImgs.length > 0) return true;
        try {
          const uploadedStr = currentQ.anwserItem[0]?.anwserValue;
          if (!uploadedStr) return false;
          const uploaded = JSON.parse(uploadedStr);
          return Array.isArray(uploaded) && uploaded.length > 0;
        } catch {
          return false;
        }
      case 10:
        // Grid
        try {
          const grid = JSON.parse(currentQ.anwserItem[0]?.anwserValue || '[]');
          return grid.some(row => row.rowValue?.some(col => col.colValue !== '' && col.colValue !== false));
        } catch {
          return false;
        }
      case 16:
        // Audio
        try {
          const audioStr = currentQ.anwserItem[0]?.anwserValue;
          if (!audioStr) return false;
          const audioArray = JSON.parse(audioStr);
          return Array.isArray(audioArray) && audioArray.length > 0;
        } catch {
          return false;
        }
      default:
        return true;
    }
  }, [isStepMode, isLocked, currentStep, visibleQuestions, state.imageQuestion]);
  const handleNext = _react.default.useCallback(() => {
    if (!isLastStep && canGoNext) {
      setCurrentStep(prev => Math.min(prev + 1, totalSteps - 1));
    }
  }, [isLastStep, canGoNext, totalSteps]);
  const handlePrevious = _react.default.useCallback(() => {
    if (!isFirstStep) {
      setCurrentStep(prev => Math.max(prev - 1, 0));
    }
  }, [isFirstStep]);

  // ============================================================
  // Render states (after all hooks)
  // ============================================================
  if (state.loading) {
    return /*#__PURE__*/_react.default.createElement(_reactNative.View, {
      style: styles.center
    }, /*#__PURE__*/_react.default.createElement(_reactNative.ActivityIndicator, {
      size: "large",
      color: "#4285F4"
    }), /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
      style: styles.loadingText
    }, "\u0110ang t\u1EA3i form..."));
  }
  if (state.expired) {
    return /*#__PURE__*/_react.default.createElement(_FormExpired.FormExpired, null);
  }
  if (state.sended) {
    return /*#__PURE__*/_react.default.createElement(_FormSuccess.FormSuccess, null);
  }
  if (!state.formData) {
    return /*#__PURE__*/_react.default.createElement(_reactNative.View, {
      style: styles.center
    }, /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
      style: styles.emptyText
    }, "Kh\xF4ng t\xECm th\u1EA5y form."));
  }

  // ============================================================
  // Show Intro Screen (before starting the survey)
  // ============================================================
  if (showIntro && mode === 'fill') {
    return /*#__PURE__*/_react.default.createElement(_FormIntro.FormIntro, {
      title: state.formData.title,
      subTitle: state.formData.subTitle,
      banner: state.formData.banner,
      fallbackBanner: effectiveFallbackBanner,
      baseUrl: resolvedBaseUrl,
      fromDate: state.formData.fromDate,
      toDate: state.formData.toDate,
      fromTime: state.formData.fromTime,
      toTime: state.formData.toTime,
      locked: isLocked,
      isDone: isDone,
      onStart: () => {
        setShowIntro(false);
        // Xem lại thì không cần đếm giờ
        if (!isLocked && !isDone) setStartTime(new Date());
      }
    });
  }

  // ============================================================
  // Render Form
  // ============================================================
  return /*#__PURE__*/_react.default.createElement(_reactNative.View, {
    style: [styles.container, style]
  }, /*#__PURE__*/_react.default.createElement(_reactNative.ScrollView, {
    style: styles.scroll,
    contentContainerStyle: styles.scrollContent,
    keyboardShouldPersistTaps: "handled"
  }, startTime && mode === 'fill' && !isLocked && /*#__PURE__*/_react.default.createElement(_reactNative.View, {
    style: styles.timerContainer
  }, /*#__PURE__*/_react.default.createElement(_FormTimer.FormTimer, {
    startTime: startTime
  })), isLocked && mode === 'fill' && /*#__PURE__*/_react.default.createElement(_reactNative.View, {
    style: styles.lockedBar
  }, /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
    style: styles.lockedBarText
  }, "\uD83D\uDD12 Kh\u1EA3o s\xE1t \u0111\xE3 b\u1ECB kho\xE1 - ch\u1EC9 xem l\u1EA1i")), displayMode === 'all' && /*#__PURE__*/_react.default.createElement(_react.default.Fragment, null, /*#__PURE__*/_react.default.createElement(_FormBanner.FormBanner, {
    banner: state.formData.banner,
    fallbackBanner: effectiveFallbackBanner,
    baseUrl: resolvedBaseUrl
  }), /*#__PURE__*/_react.default.createElement(_FormTitle.FormTitle, {
    formData: state.formData
  })), /*#__PURE__*/_react.default.createElement(_FormUserInfo.FormUserInfo, {
    formData: state.formData,
    employees: state.employees,
    shops: state.shops,
    selectedEmployee: state.selectedEmployee,
    selectedShop: state.selectedShop,
    onSelectEmployee: handleSelectEmployee,
    onSelectShop: setSelectedShop,
    hasPropShopId: typeof shopId === 'number' && shopId > 0,
    readOnly: isLocked
  }), questionsToDisplay.map(question => {
    const clItem = state.checkList.find(c => c.questionId === question.questionId);
    return /*#__PURE__*/_react.default.createElement(_QuestionItem.QuestionItem, {
      key: question.questionId,
      question: question,
      checkItem: clItem,
      provinces: [],
      districts: [],
      towns: [],
      cameraImages: state.imageQuestion,
      onCapture: handleCapture,
      onDeleteCameraImage: deleteCameraImage,
      onDeleteUploadedImage: deleteUploadedImage,
      onUploadImages: handleUploadImages,
      onUploadAudio: handleUploadAudio,
      onPickImageFromGallery: handlePickImageFromGallery,
      onCaptureImageFromCamera: handleCaptureImageFromCamera,
      onRecordAudio: handleRecordAudio,
      onPickAudioFromFiles: handlePickAudioFromFiles,
      filesBasePath: filesBasePath,
      dvhc2025: dvhc2025 || defaultDvhc2025Data,
      baseUrl: resolvedBaseUrl,
      readOnly: isLocked,
      displayMode: displayMode,
      onChange: (q, v, ans) => handleOnChange(q, v, ans)
    });
  }), /*#__PURE__*/_react.default.createElement(_reactNative.View, {
    style: {
      height: 80
    }
  })), mode !== 'view' && (isStepMode ? /*#__PURE__*/_react.default.createElement(_StepNavigation.StepNavigation, {
    currentStep: currentStep,
    totalSteps: totalSteps,
    onPrevious: handlePrevious,
    onNext: handleNext,
    onSubmit: handleSubmit,
    isFirstStep: isFirstStep,
    isLastStep: isLastStep,
    canGoNext: canGoNext,
    isSubmitting: state.isSubmitting,
    readOnly: isLocked
  }) : isLocked ? null : /*#__PURE__*/_react.default.createElement(_reactNative.View, {
    style: styles.footer
  }, /*#__PURE__*/_react.default.createElement(_reactNative.TouchableOpacity, {
    style: [styles.submitBtn, state.isSubmitting && styles.submitBtnDisabled],
    onPress: handleSubmit,
    disabled: state.isSubmitting,
    activeOpacity: 0.8
  }, state.isSubmitting ? /*#__PURE__*/_react.default.createElement(_reactNative.ActivityIndicator, {
    color: "#fff"
  }) : /*#__PURE__*/_react.default.createElement(_react.default.Fragment, null, /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
    style: styles.submitIcon
  }, "\u2601"), /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
    style: styles.submitText
  }, "G\u1EEDi"))))));
}

// ============================================================
// Styles
// ============================================================
const styles = _reactNative.StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA'
  },
  scroll: {
    flex: 1
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 16
  },
  lockedBar: {
    backgroundColor: '#FDECEA',
    borderLeftWidth: 4,
    borderLeftColor: '#EA4335',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16
  },
  lockedBarText: {
    color: '#C5221F',
    fontWeight: '600',
    fontSize: 14
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#5F6368',
    fontWeight: '500'
  },
  emptyText: {
    fontSize: 16,
    color: '#5F6368'
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#DADCE0',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4285F4',
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 32,
    minWidth: 180,
    shadowColor: '#4285F4',
    shadowOffset: {
      width: 0,
      height: 4
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4
  },
  submitBtnDisabled: {
    opacity: 0.5
  },
  submitIcon: {
    fontSize: 20,
    marginRight: 8
  },
  submitText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5
  }
});
//# sourceMappingURL=SFormResult.js.map