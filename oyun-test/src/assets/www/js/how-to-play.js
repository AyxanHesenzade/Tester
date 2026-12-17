


const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const app = window.BlockMakerApp;

if (!app) {
    throw new Error("BlockMakerApp must be loaded before how-to-play.js");
}

let currentLanguage = app.getLanguage();


function uiText(key, parameters) {

    return app.t(key, parameters, currentLanguage);

}


let W, H;
let layoutScale = 1;
let layoutOffsetY = 0;


const LAYOUT_WIDTH = 340;
const LAYOUT_HEIGHT = 690;
const LAYOUT_PADDING = 8;


function updateLayout() {

    const widthScale =
        (W - LAYOUT_PADDING * 2) / LAYOUT_WIDTH;

    const heightScale =
        (H - LAYOUT_PADDING * 2) / LAYOUT_HEIGHT;

    layoutScale = Math.max(
        0.1,
        Math.min(1, widthScale, heightScale)
    );

    const heightIsConstrained =
        heightScale < 1 &&
        heightScale <= widthScale;

    layoutOffsetY =
        heightIsConstrained ?
            Math.max(
                LAYOUT_PADDING,
                (H - LAYOUT_HEIGHT * layoutScale) / 2
            ) :
            0;

}


function beginLayout() {

    ctx.save();
    ctx.translate(W / 2, layoutOffsetY);
    ctx.scale(layoutScale, layoutScale);
    ctx.translate(-W / 2, 0);

}


function getLayoutPoint(event) {

    return {
        x:
            W / 2 +
            (event.clientX - W / 2) / layoutScale,
        y:
            (event.clientY - layoutOffsetY) /
            layoutScale
    };

}


function resize() {

    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;

    updateLayout();

}


resize();

window.onresize = resize;




let pulse = 0;


function applyLanguage() {

    currentLanguage = app.getLanguage();
    document.title = uiText("help.documentTitle");
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", uiText("help.aria"));

}


applyLanguage();






function draw() {


    ctx.clearRect(
        0,
        0,
        W,
        H
    );



    drawBackground();

    beginLayout();




    ctx.textAlign = "center";


    const pageTitle = uiText("help.title");
    const titleFontSize = fitFontSize(
        pageTitle,
        40,
        25,
        320,
        "bold"
    );
    ctx.font = `bold ${titleFontSize}px Arial`;


    ctx.shadowColor = "#00d9ff";
    ctx.shadowBlur = 20;


    ctx.fillStyle = "white";


    ctx.fillText(
        pageTitle,
        W / 2,
        100
    );



    ctx.shadowBlur = 0;






    drawStep(
        170,
        "1",
        uiText("help.step1.title"),
        uiText("help.step1.body")
    );



    drawStep(
        290,
        "2",
        uiText("help.step2.title"),
        uiText("help.step2.body")
    );



    drawStep(
        410,
        "3",
        uiText("help.step3.title"),
        uiText("help.step3.body")
    );



    drawStep(
        530,
        "🏆",
        uiText("help.step4.title"),
        uiText("help.step4.body")
    );







    drawButton(
        W / 2,
        650,
        240,
        60,
        uiText("common.back"),
        "#ff3b81"
    );

    ctx.restore();



    requestAnimationFrame(draw);


}









function drawBackground() {


    let g =
        ctx.createLinearGradient(
            0,
            0,
            0,
            H
        );


    g.addColorStop(
        0,
        "#18182b"
    );


    g.addColorStop(
        1,
        "#080810"
    );


    ctx.fillStyle = g;


    ctx.fillRect(
        0,
        0,
        W,
        H
    );


}









function drawStep(y, icon, title, text) {



    // kart


    ctx.fillStyle =
        "rgba(255,255,255,0.08)";



    ctx.beginPath();


    ctx.roundRect(

        W / 2 - 170,

        y - 50,

        340,

        90,

        20

    );


    ctx.fill();





    // ikon


    ctx.font = "35px Arial";


    ctx.textAlign = "left";


    ctx.fillText(
        icon,
        W / 2 - 145,
        y + 10
    );





    ctx.textAlign = "left";


    const titleFontSize = fitFontSize(
        title,
        22,
        14,
        245,
        "bold"
    );
    ctx.font = `bold ${titleFontSize}px Arial`;


    ctx.fillStyle = "white";


    ctx.fillText(

        title,

        W / 2 - 90,

        y - 5

    );




    const bodyFontSize = fitFontSize(
        text,
        16,
        12,
        245,
        "normal"
    );
    ctx.font = `${bodyFontSize}px Arial`;


    ctx.fillStyle = "#aaa";


    ctx.fillText(

        text,

        W / 2 - 90,

        y + 25

    );



}









function drawButton(x, y, w, h, text, color) {


    let g =
        ctx.createLinearGradient(

            x - w / 2,
            y - h / 2,
            x + w / 2,
            y + h / 2

        );



    g.addColorStop(
        0,
        "#fff"
    );


    g.addColorStop(
        0.25,
        color
    );


    g.addColorStop(
        1,
        "#222"
    );



    ctx.fillStyle = g;



    ctx.shadowColor = color;

    ctx.shadowBlur = 15;



    ctx.beginPath();


    ctx.roundRect(

        x - w / 2,

        y - h / 2,

        w,

        h,

        18

    );


    ctx.fill();



    ctx.shadowBlur = 0;



    ctx.fillStyle = "white";


    ctx.textAlign = "center";


    const buttonFontSize = fitFontSize(
        text,
        22,
        15,
        w - 24,
        "bold"
    );
    ctx.font = `bold ${buttonFontSize}px Arial`;


    ctx.fillText(

        text,

        x,

        y + 7

    );



}








function fitFontSize(text, maximum, minimum, maxWidth, weight) {

    ctx.font = `${weight} ${maximum}px Arial`;
    const measuredWidth = ctx.measureText(text).width;

    if (measuredWidth <= maxWidth || measuredWidth <= 0) {
        return maximum;
    }

    return Math.max(
        minimum,
        Math.floor(maximum * maxWidth / measuredWidth)
    );

}




canvas.addEventListener(
    "pointerdown",
    e => {


        const point = getLayoutPoint(e);
        let x = point.x;
        let y = point.y;



        if (

            x > W / 2 - 120 &&
            x < W / 2 + 120 &&
            y > 620 &&
            y < 690

        ) {


            app.navigate("home");


        }


    });


document.addEventListener("blockmaker:languagechange", applyLanguage);
window.addEventListener("pageshow", applyLanguage);





draw();
