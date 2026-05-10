function showAlert(type, title, message) {
  Swal.fire({
    icon: type,
    title: title,
    text: message,
    confirmButtonText: 'OK',
    backdrop: 'rgba(0, 0, 0, 0.8)',
    background: 'linear-gradient(135deg, #1a2a3a 0%, #0f1f2f 100%)',
    color: '#e0e0e0',
    confirmButtonColor: '#4dff5a',
    customClass: {
      popup: 'swal-velatron-popup',
      title: 'swal-velatron-title',
      confirmButton: 'swal-velatron-button'
    }
  });
}
