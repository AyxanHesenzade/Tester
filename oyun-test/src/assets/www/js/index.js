


const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const app = window.BlockMakerApp;

if (!app) {
    throw new Error("BlockMakerApp must be loaded before index.js");
}

let currentLanguage = app.getLanguage();


function uiText(key, parameters) {

    return app.t(key, parameters, currentLanguage);

}


let W, H;
let layoutScale = 1;
let layoutOffsetY = 0;


const LAYOUT_WIDTH = 310;
const LAYOUT_HEIGHT = 760;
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



let bestScore =
    app.getBestScore();


function applyLanguage() {

    currentLanguage = app.getLanguage();
    document.title = uiText("home.documentTitle");
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", uiText("home.aria"));

}


applyLanguage();





const blockColors = [

    "#00d9ff",
    "#ff3b81",
    "#8cff00",
    "#ffcc00",
    "#9b59ff"

];








function draw() {


    ctx.clearRect(
        0,
        0,
        W,
        H
    );



    pulse += 0.04;



    drawBackground();

    beginLayout();

    drawLogo();


    drawBest();



    drawButton(
        W / 2,
        440,
        300,
        75,
        uiText("home.play"),
        "#00d9ff"
    );



    drawButton(
        W / 2,
        535,
        260,
        60,
        uiText("home.settings"),
        "#9b59ff"
    );



    drawButton(
        W / 2,
        610,
        260,
        60,
        uiText("home.help"),
        "#ff3b81"
    );




    drawBottom();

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
        "#171735"
    );


    g.addColorStop(
        1,
        "#050508"
    );



    ctx.fillStyle = g;


    ctx.fillRect(
        0,
        0,
        W,
        H
    );





    // arxa bloklar


    for (let i = 0; i < 18; i++) {


        let x =
            (i * 93) % W;


        let y =
            120 + (i * 73) % 500;



        let move =
            Math.sin(
                pulse + i
            ) * 8;



        drawBlock(

            x,

            y + move,

            38,

            blockColors[
            i % blockColors.length
            ]

        );



    }


}









function drawLogo() {



    ctx.textAlign = "center";



    ctx.shadowColor = "#00d9ff";

    ctx.shadowBlur =
        25 + Math.sin(pulse) * 8;



    let gradient =
        ctx.createLinearGradient(
            0,
            100,
            0,
            250
        );



    gradient.addColorStop(
        0,
        "#ffffff"
    );


    gradient.addColorStop(
        0.25,
        "#00d9ff"
    );


    gradient.addColorStop(
        1,
        "#ff3b81"
    );



    ctx.fillStyle = gradient;


    ctx.font = "bold 70px Arial";


    ctx.fillText(
        "BLOCK",
        W / 2,
        180
    );





    ctx.fillStyle = "white";


    ctx.font = "bold 42px Arial";


    ctx.fillText(
        "MATCH",
        W / 2,
        235
    );



    ctx.shadowBlur = 0;


}









function drawBest() {


    ctx.fillStyle =
        "rgba(255,255,255,0.12)";



    ctx.beginPath();


    ctx.roundRect(

        20,
        35,
        200,
        55,
        20

    );


    ctx.fill();



    ctx.fillStyle = "#ffcc00";


    ctx.font = "bold 20px Arial";


    ctx.textAlign = "left";


    ctx.fillText(

        "🏆 " + app.formatNumber(bestScore, currentLanguage),

        45,

        70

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








function drawButton(x, y, w, h, text, color) {



    let scale =
        1 + Math.sin(pulse * 2) * 0.03;



    let nw = w * scale;

    let nh = h * scale;



    let gradient =
        ctx.createLinearGradient(

            x - nw / 2,

            y - nh / 2,

            x + nw / 2,

            y + nh / 2

        );



    gradient.addColorStop(
        0,
        "#ffffff"
    );


    gradient.addColorStop(
        0.12,
        color
    );


    gradient.addColorStop(
        0.68,
        color
    );


    gradient.addColorStop(
        0.86,
        "#343444"
    );


    gradient.addColorStop(
        1,
        "#222"
    );



    ctx.fillStyle = gradient;



    ctx.shadowColor = color;


    ctx.shadowBlur =
        20 + Math.sin(pulse) * 10;



    ctx.beginPath();


    ctx.roundRect(

        x - nw / 2,

        y - nh / 2,

        nw,

        nh,

        22

    );


    ctx.fill();



    ctx.shadowBlur = 0;





    ctx.strokeStyle =
        "rgba(255,255,255,0.45)";


    ctx.lineWidth = 2;



    ctx.beginPath();


    ctx.roundRect(

        x - nw / 2 + 3,

        y - nh / 2 + 3,

        nw - 6,

        nh - 6,

        20

    );


    ctx.stroke();





    ctx.fillStyle = "white";


    ctx.textAlign = "center";


    const buttonFontSize = fitFontSize(
        text,
        24,
        15,
        nw - 24,
        "bold"
    );
    ctx.font = `bold ${buttonFontSize}px Arial`;


    ctx.shadowColor = "white";

    ctx.shadowBlur = 5;



    ctx.fillText(

        text,

        x,

        y + 8

    );



    ctx.shadowBlur = 0;



}









function drawBlock(x, y, size, color) {


    let g =
        ctx.createLinearGradient(
            x,
            y,
            x,
            y + size
        );



    g.addColorStop(
        0,
        "#ffffff"
    );


    g.addColorStop(
        0.3,
        color
    );


    g.addColorStop(
        1,
        "#222"
    );



    ctx.fillStyle = g;



    ctx.beginPath();


    ctx.roundRect(

        x,

        y,

        size,

        size,

        8

    );



    ctx.fill();



    ctx.strokeStyle =
        "rgba(255,255,255,.5)";


    ctx.stroke();



}









function drawBottom() {



    drawButton(

        W / 2 - 95,

        720,

        130,

        50,

        "⚙",

        "#9b59ff"

    );



    drawButton(

        W / 2 + 95,

        720,

        130,

        50,

        "🔒",

        "#ffcc00"

    );


}








canvas.addEventListener(
    "pointerdown",
    e => {


        const point = getLayoutPoint(e);
        let x = point.x;

        let y = point.y;



        if (

            x > W / 2 - 150 &&
            x < W / 2 + 150 &&
            y > 400 &&
            y < 490

        ) {

            app.navigate("levels");

            return;

        }





        if (

            x > W / 2 - 130 &&
            x < W / 2 + 130 &&
            y > 500 &&
            y < 570

        ) {

            app.navigate("settings");

            return;

        }




        if (

            x > W / 2 - 130 &&
            x < W / 2 + 130 &&
            y > 580 &&
            y < 650

        ) {

            app.navigate("help");

            return;

        }

        if (

            x > W / 2 - 160 &&
            x < W / 2 - 30 &&
            y > 690 &&
            y < 750

        ) {

            app.navigate("settings");

            return;

        }

        if (

            x > W / 2 + 30 &&
            x < W / 2 + 160 &&
            y > 690 &&
            y < 750

        ) {

            app.navigate("privacy");

        }


    });


document.addEventListener("blockmaker:languagechange", applyLanguage);
window.addEventListener("pageshow", () => {
    bestScore = app.getBestScore();
    applyLanguage();
});






draw();
