// menu-toggle function
document.addEventListener('DOMContentLoaded', function() {
    // Menu toggle for all screen sizes
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.querySelector('.nav-menu');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            menuToggle.innerHTML = navMenu.classList.contains('active')
                ? '<i class="fas fa-times"></i>'
                : '<i class="fas fa-bars"></i>';
        });
    }

    // Close menu when clicking on a link (all screen sizes)
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            menuToggle.innerHTML = '<i class="fas fa-bars"></i>';
        });
    });
});

// validating user input on the form page
document.getElementById("certificationForm").addEventListener("submit", function(event) {
  event.preventDefault(); // prevent immediate submission

  let isValid = true;
  let errorMessage = "";
  const requiredFields = this.querySelectorAll("input[required]");

  requiredFields.forEach(field => {
    field.classList.remove("error"); // reset error styling

    if (!field.value.trim()) {
      isValid = false;
      field.classList.add("error");
    }
  });

  if (!isValid) {
    errorMessage = "⚠️ Please fill in all required fields before continuing.";
    document.getElementById("error-message").textContent = errorMessage;
    return;
  }

  // If all fields are filled → redirect to upload page
  window.location.href = "upload.html";
});
