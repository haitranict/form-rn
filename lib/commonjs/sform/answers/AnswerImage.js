"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.AnswerImage = AnswerImage;
var _react = _interopRequireDefault(require("react"));
var _reactNative = require("react-native");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
/**
 * Normalize image URI for display
 * Handles paths like: file://20260313/xxx.jpg or absolute paths
 */
function normalizeImageUri(uri, basePath) {
  if (!uri) return '';

  // Already absolute HTTP(S) URI
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri;
  }

  // Already absolute file path - return as-is
  if (uri.startsWith('file:///')) {
    return uri;
  }

  // Handle file:// prefix (relative path with scheme)
  // e.g., file://20260316/xxx.jpg
  if (uri.startsWith('file://')) {
    const relativePath = uri.substring(7); // Remove 'file://'
    if (basePath) {
      const cleanBase = basePath.replace(/\/$/, ''); // Remove trailing slash
      // Check if basePath already has file:// scheme
      if (cleanBase.startsWith('file://')) {
        return `${cleanBase}/${relativePath}`;
      }
      // basePath is plain path, add file:// scheme
      return `file://${cleanBase}/${relativePath}`;
    }
    return uri; // No basePath, return as-is
  }

  // Plain relative path (no scheme)
  // e.g., 20260316/xxx.jpg or /uploaded/20260316/xxx.jpg
  if (basePath && (!uri.startsWith('/') || uri.startsWith('/uploaded/'))) {
    const cleanBase = basePath.replace(/\/$/, ''); // Remove trailing slash
    const relPath = uri.replace(/^\/+uploaded\//i, '');
    // Check if basePath already has file:// scheme
    if (cleanBase.startsWith('file://')) {
      return `${cleanBase}/${relPath}`;
    }
    // basePath is plain path, add file:// scheme
    return `file://${cleanBase}/${relPath}`;
  }

  // Absolute local path without file:// scheme
  // e.g., /data/user/0/com.app/files/xxx.jpg
  if (uri.startsWith('/')) {
    return `file://${uri}`;
  }

  // Fallback: return as-is
  return uri;
}
function AnswerImage({
  question,
  onChange,
  onDelete,
  onUpload,
  onPickFromGallery,
  onCaptureFromCamera,
  filesBasePath
}) {
  const raw = question.anwserItem[0].anwserValue;
  let images = [];
  try {
    if (raw) images = JSON.parse(raw);
  } catch {/* ignore */}

  // Check max limit
  const max = question.max ? Number(question.max) : 0;
  const isMaxReached = max > 0 && images.length >= max;
  const handlePickFromGallery = () => {
    if (isMaxReached) {
      _reactNative.Alert.alert('Giới hạn', `Đã đạt giới hạn tối đa ${max} ảnh. Vui lòng xóa ảnh cũ trước khi thêm ảnh mới.`);
      return;
    }
    if (onPickFromGallery) {
      onPickFromGallery(question);
    } else {
      _reactNative.Alert.alert('Image Picker', 'Vui lòng truyền callback onPickFromGallery để chọn ảnh từ gallery');
    }
  };
  const handleCaptureFromCamera = () => {
    if (isMaxReached) {
      _reactNative.Alert.alert('Giới hạn', `Đã đạt giới hạn tối đa ${max} ảnh. Vui lòng xóa ảnh cũ trước khi chụp ảnh mới.`);
      return;
    }
    if (onCaptureFromCamera) {
      onCaptureFromCamera(question);
    } else {
      _reactNative.Alert.alert('Camera', 'Vui lòng truyền callback onCaptureFromCamera để chụp ảnh');
    }
  };
  const handleClear = () => {
    onChange(question, 'clear');
  };
  return /*#__PURE__*/_react.default.createElement(_reactNative.View, {
    style: styles.container
  }, images.length > 0 && /*#__PURE__*/_react.default.createElement(_reactNative.ScrollView, {
    horizontal: true,
    showsHorizontalScrollIndicator: false,
    contentContainerStyle: styles.scrollContent
  }, images.map((url, index) => {
    const displayUri = normalizeImageUri(url, filesBasePath);
    console.log(`[AnswerImage] Image ${index + 1}: original="${url}" → display="${displayUri}"`);
    return /*#__PURE__*/_react.default.createElement(_reactNative.View, {
      key: `${url}_${index}`,
      style: styles.imgWrapper
    }, /*#__PURE__*/_react.default.createElement(_reactNative.Image, {
      source: {
        uri: displayUri
      },
      style: styles.img,
      resizeMode: "cover",
      onError: e => {
        console.error(`[AnswerImage] Failed to load image: ${displayUri}`, e.nativeEvent);
      },
      onLoad: () => {
        console.log(`[AnswerImage] Successfully loaded: ${displayUri}`);
      }
    }), /*#__PURE__*/_react.default.createElement(_reactNative.TouchableOpacity, {
      style: styles.deleteBtn,
      onPress: () => onDelete(question.questionId, url),
      activeOpacity: 0.7
    }, /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
      style: styles.deleteText
    }, "\u2715")), /*#__PURE__*/_react.default.createElement(_reactNative.View, {
      style: styles.imageCount
    }, /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
      style: styles.imageCountText
    }, index + 1, "/", images.length)));
  })), /*#__PURE__*/_react.default.createElement(_reactNative.View, {
    style: styles.actions
  }, /*#__PURE__*/_react.default.createElement(_reactNative.TouchableOpacity, {
    style: [styles.btn, isMaxReached && styles.btnDisabled],
    onPress: handlePickFromGallery,
    activeOpacity: 0.7,
    disabled: isMaxReached
  }, /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
    style: styles.btnIcon
  }, "\uD83D\uDDBC"), /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
    style: [styles.btnText, isMaxReached && styles.btnTextDisabled]
  }, "Th\u01B0 vi\u1EC7n")), /*#__PURE__*/_react.default.createElement(_reactNative.TouchableOpacity, {
    style: [styles.btn, isMaxReached && styles.btnDisabled],
    onPress: handleCaptureFromCamera,
    activeOpacity: 0.7,
    disabled: isMaxReached
  }, /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
    style: styles.btnIcon
  }, "\uD83D\uDCF7"), /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
    style: [styles.btnText, isMaxReached && styles.btnTextDisabled]
  }, "Ch\u1EE5p \u1EA3nh")), images.length > 0 && /*#__PURE__*/_react.default.createElement(_reactNative.TouchableOpacity, {
    style: [styles.btn, styles.clearBtn],
    onPress: handleClear,
    activeOpacity: 0.7
  }, /*#__PURE__*/_react.default.createElement(_reactNative.Text, {
    style: [styles.btnText, styles.clearBtnText]
  }, "Xo\xE1 t\u1EA5t c\u1EA3"))));
}
const styles = _reactNative.StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#FAFAFA'
  },
  scrollContent: {
    paddingVertical: 8,
    paddingRight: 8
  },
  imgWrapper: {
    position: 'relative',
    marginRight: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    ..._reactNative.Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 2
        },
        shadowOpacity: 0.1,
        shadowRadius: 4
      },
      android: {
        elevation: 3
      }
    })
  },
  img: {
    width: 120,
    height: 120,
    borderRadius: 8
  },
  deleteBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#EA4335',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    ..._reactNative.Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 1
        },
        shadowOpacity: 0.2,
        shadowRadius: 2
      },
      android: {
        elevation: 2
      }
    })
  },
  deleteText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14
  },
  imageCount: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4
  },
  imageCountText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600'
  },
  actions: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
    flexWrap: 'wrap'
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#4285F4',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#fff'
  },
  btnDisabled: {
    borderColor: '#CCCCCC',
    backgroundColor: '#F5F5F5',
    opacity: 0.6
  },
  clearBtn: {
    borderColor: '#EA4335',
    backgroundColor: '#FFF5F5'
  },
  btnIcon: {
    fontSize: 18,
    marginRight: 6
  },
  btnText: {
    fontSize: 14,
    color: '#202124',
    fontWeight: '500'
  },
  btnTextDisabled: {
    color: '#999999'
  },
  clearBtnText: {
    color: '#EA4335'
  }
});
//# sourceMappingURL=AnswerImage.js.map