// ======== عناصر الفورم ========
const form = document.getElementById("surveyForm");
const steps = document.querySelectorAll(".step");
const nextBtns = document.querySelectorAll(".nextBtn");
const prevBtns = document.querySelectorAll(".prevBtn");
const progressBar = document.getElementById("progressBar");
const submitBtn = document.getElementById("submitBtn");

let currentStep = 0;

// منع الإرسال إذا تم مسبقًا
if (localStorage.getItem("survey_sent")) {
    submitBtn.disabled = true;
    Swal.fire({
        icon: 'info',
        title: 'تم الإرسال مسبقًا ✅',
        text: 'لقد أرسلت بياناتك بالفعل.',
        confirmButtonText: 'حسناً'
    });
}

// إظهار حقل أخرى عند اختيار "أخرى"
document.querySelectorAll("select[data-other]").forEach(select => {
    const other = select.parentElement.querySelector(".other-input");
    select.addEventListener("change", () => {
        if (select.value === "other") {
            other.style.display = "block";
            other.required = true;
        } else {
            other.style.display = "none";
            other.required = false;
            other.value = "";
        }
    });
});

// حفظ تلقائي لكل حرف
form.querySelectorAll("input, select, textarea").forEach(el => {
    const saved = localStorage.getItem(el.name);
    if (saved) el.value = saved;
    el.addEventListener("input", () => {
        localStorage.setItem(el.name, el.value);
    });
});

// عرض الخطوة الحالية
function showStep(n) {
    steps.forEach((step, i) => {
        step.classList.toggle("step-active", i === n);
    });
    progressBar.style.width = ((n + 1) / steps.length) * 100 + "%";
}
showStep(currentStep);

// أزرار التالي
nextBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        const stepFields = steps[currentStep].querySelectorAll("input, select, textarea");
        let valid = true;
        stepFields.forEach(field => {
            if (field.required && !field.value) {
                valid = false;
                field.reportValidity();
            }
        });
        if (valid) {
            currentStep++;
            showStep(currentStep);
        }
    });
});

// أزرار السابق
prevBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        currentStep--;
        showStep(currentStep);
    });
});

// توليد UUID
function generateUUID() {
    return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
}

// ======== إرسال البيانات ========
form.addEventListener("submit", async e => {
    e.preventDefault();

    submitBtn.disabled = true;

    Swal.fire({
        title: 'جاري الإرسال...',
        didOpen: () => {
            Swal.showLoading();
        },
        allowOutsideClick: false,
        allowEscapeKey: false
    });

    const formData = new FormData(form);
    formData.append("uuid", generateUUID());

    try {
        const res = await fetch(
            "https://script.google.com/macros/s/AKfycbzBGE0nhqlSYX5EPec9XMger2eUOtmWdoQO3mIUJjB9jIpWCS2ORBy7T0TKUBVA3AZV/exec",
            {
                method: "POST",
                body: formData
            }
        );

        const json = await res.json();

        Swal.close();

        if (json.exists) {
            Swal.fire({
                icon: 'error',
                title: 'البريد موجود مسبقًا ❌',
                text: 'الرجاء استخدام بريد آخر.',
                confirmButtonText: 'حسناً'
            });
            submitBtn.disabled = false;
            return;
        }

        if (json.success) {
            Swal.fire({
                icon: 'success',
                title: 'تم الإرسال بنجاح ✔',
                html: 'لقد أرسلت بياناتك ولن تستطيع الإرسال مرة أخرى.',
                allowOutsideClick: false,
                allowEscapeKey: false,
                showConfirmButton: false,
                timer: 5000,
                didOpen: () => {
                    Swal.showLoading();
                },
                willClose: () => {
                    location.reload(); // إعادة تحميل الصفحة بعد 5 ثواني
                }
            });
            localStorage.clear();
            localStorage.setItem("survey_sent", "true");
            form.reset();
            submitBtn.disabled = true;
        } else {
            Swal.fire({
                icon: 'error',
                title: 'حدث خطأ!',
                text: json.error || 'حاول مرة أخرى',
                confirmButtonText: 'حسناً'
            });
            submitBtn.disabled = false;
        }

    } catch (err) {
        console.error(err);
        Swal.close();
        Swal.fire({
            icon: 'error',
            title: 'فشل الاتصال',
            text: 'تحقق من اتصالك بالإنترنت وحاول مرة أخرى.',
            confirmButtonText: 'حسناً'
        });
        submitBtn.disabled = false;
    }
});

