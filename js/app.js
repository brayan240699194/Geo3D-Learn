import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { VRButton } from "three/addons/webxr/VRButton.js";


const canvas = document.querySelector("#canvas");

const scene = new THREE.Scene();

scene.background = new THREE.Color(0xd6ecff);


const panelWidth = 300;


const camera = new THREE.PerspectiveCamera(
    45,
    (window.innerWidth - panelWidth) / window.innerHeight,
    0.1,
    1000
);


camera.position.set(8, 6, 8);
camera.lookAt(0, 0, 0);



const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true
});

renderer.xr.enabled = true;

document.body.appendChild(
    VRButton.createButton(renderer)
);


renderer.setSize(
    window.innerWidth - panelWidth,
    window.innerHeight
);


renderer.setPixelRatio(window.devicePixelRatio);


renderer.shadowMap.enabled = true;

renderer.shadowMap.type = THREE.PCFSoftShadowMap;



const controls = new OrbitControls(
    camera,
    renderer.domElement
);


controls.enableDamping = true;

controls.saveState();




// GRID

const grid = new THREE.GridHelper(

    20,

    20,

    0x555555,

    0xaaaaaa

);


scene.add(grid);



// PISO

const floor = new THREE.Mesh(

    new THREE.PlaneGeometry(30, 30),

    new THREE.MeshStandardMaterial({

        color: 0xe5e7eb,

        roughness: 0.9,

        metalness: 0,

        side: THREE.DoubleSide

    })

);


floor.rotation.x = -Math.PI / 2;

floor.position.y = -1.5;


scene.add(floor);



// EJES

const axes = new THREE.AxesHelper(5);

scene.add(axes);




// ILUMINACIÓN

const ambient = new THREE.AmbientLight(
    0xffffff,
    1.2
);

scene.add(ambient);



const light1 = new THREE.DirectionalLight(
    0xffffff,
    3
);


light1.position.set(
    10,
    15,
    10
);


light1.castShadow = true;


scene.add(light1);




const light2 = new THREE.DirectionalLight(
    0xffffff,
    1
);


light2.position.set(
    -10,
    8,
    -10
);


scene.add(light2);






// VARIABLES GLOBALES

let mesh;

let rotating = false;

let exploded = false;

let originalPosition;


let points;

let edges;

let dimensions = [];




const material = new THREE.MeshPhysicalMaterial({

    color: 0x2196f3,

    metalness: 0.15,

    roughness: 0.25,

    clearcoat: 1,

    clearcoatRoughness: 0

});





function createFigure(type, size) {


    if (mesh) {

        scene.remove(mesh);

        points = null;

        edges = null;

    }


    clearDimensions();


    exploded = false;



    let geometry;



    switch (type) {


        case "cube":


            geometry = new THREE.BoxGeometry(
                size,
                size,
                size
            );


            updateData(

                Math.pow(size, 3),

                6 * Math.pow(size, 2),

                6,

                12,

                8

            );


            break;




        case "sphere":


            geometry = new THREE.SphereGeometry(

                size / 2,

                64,

                64

            );


            updateData(

                (4 / 3) * Math.PI * Math.pow(size / 2, 3),

                4 * Math.PI * Math.pow(size / 2, 2),

                "∞",

                "0",

                "0"

            );


            break;





        case "cylinder":


            geometry = new THREE.CylinderGeometry(

                size / 2,

                size / 2,

                size,

                64

            );


            updateData(

                Math.PI * Math.pow(size / 2, 2) * size,

                2 * Math.PI * (size / 2) * ((size / 2) + size),

                3,

                2,

                0

            );


            break;





        case "cone":


            geometry = new THREE.ConeGeometry(

                size / 2,

                size,

                64

            );



            const r = size / 2;

            const h = size;

            const g = Math.sqrt(
                r * r + h * h
            );



            updateData(

                Math.PI * r * r * h / 3,

                Math.PI * r * (r + g),

                2,

                1,

                1

            );


            break;





        case "pyramid":


            geometry = new THREE.ConeGeometry(

                size / 2,

                size,

                4

            );



            updateData(

                Math.pow(size, 3) / 3,

                "-",

                5,

                8,

                5

            );


            break;


    }





    mesh = new THREE.Mesh(

        geometry,

        material

    );



    mesh.position.y = size / 2;


    originalPosition = mesh.position.clone();



    mesh.castShadow = true;

    mesh.receiveShadow = true;



    mesh.scale.set(
        0,
        0,
        0
    );



    scene.add(mesh);



    showDimensions(
        type,
        size
    );


}






createFigure(
    "cube",
    3
);





function updateData(
    volume,
    area,
    faces,
    edges,
    vertices
) {


    document.querySelector("#volume").textContent =

        Number(volume).toFixed ?

            Number(volume).toFixed(2)

            :

            volume;




    document.querySelector("#area").textContent =

        Number(area).toFixed ?

            Number(area).toFixed(2)

            :

            area;




    document.querySelector("#faces").textContent = faces;


    document.querySelector("#edges").textContent = edges;


    document.querySelector("#vertices").textContent = vertices;


}






const slider = document.querySelector("#sizeSlider");


const selector = document.querySelector("#figureSelect");




slider.addEventListener(
    "input",
    () => {


        createFigure(

            selector.value,

            Number(slider.value)

        );


    }

);





selector.addEventListener(
    "change",
    () => {


        createFigure(

            selector.value,

            Number(slider.value)

        );


    }

);





document
    .querySelector("#rotateBtn")
    .addEventListener(
        "click",
        () => {

            rotating = !rotating;

        }
    );





document
    .querySelector("#wireframeBtn")
    .addEventListener(
        "click",
        () => {

            material.wireframe =
                !material.wireframe;

        }
    );





document
    .querySelector("#resetBtn")
    .addEventListener(
        "click",
        () => {

            controls.reset();

        }
    );





const colorPicker = document.querySelector("#colorPicker");


if (colorPicker) {


    colorPicker.addEventListener(
        "input",
        e => {


            material.color.set(
                e.target.value
            );


        }
    );


}


// ==============================
// SELECCIÓN DE FIGURA (RAYCASTER)
// ==============================


const raycaster = new THREE.Raycaster();

const mouse = new THREE.Vector2();



window.addEventListener(
    "pointerdown",
    (event) => {


        const rect =
            renderer.domElement.getBoundingClientRect();



        mouse.x =
            ((event.clientX - rect.left) / rect.width) * 2 - 1;



        mouse.y =
            -((event.clientY - rect.top) / rect.height) * 2 + 1;



        raycaster.setFromCamera(
            mouse,
            camera
        );



        const intersects =
            raycaster.intersectObject(mesh);



        if (intersects.length > 0) {


            material.emissive.set(
                0x00ff00
            );



            setTimeout(() => {


                material.emissive.set(
                    0x000000
                );


            }, 300);



        }


    }
);






// ==============================
// ANIMACIÓN
// ==============================


function animate() {


    requestAnimationFrame(
        animate
    );



    controls.update();



    if (rotating && mesh) {


        mesh.rotation.y += 0.008;


        mesh.rotation.x =
            Math.sin(Date.now() * 0.001) * 0.15;


    }





    if (mesh) {


        mesh.scale.lerp(

            new THREE.Vector3(
                1,
                1,
                1
            ),

            0.08

        );


    }



    renderer.render(
        scene,
        camera
    );


}


animate();





// ==============================
// CAMBIO DE TAMAÑO
// ==============================


window.addEventListener(
    "resize",
    () => {


        camera.aspect =
            (window.innerWidth - panelWidth)
            /
            window.innerHeight;



        camera.updateProjectionMatrix();



        renderer.setSize(

            window.innerWidth - panelWidth,

            window.innerHeight

        );


    }
);






// ==============================
// MOSTRAR VÉRTICES
// ==============================


function showVertices() {


    if (points) {


        mesh.remove(points);


        points = null;


        return;


    }




    const geometry =
        new THREE.EdgesGeometry(
            mesh.geometry
        );



    const verticesGeometry =
        new THREE.BufferGeometry();



    verticesGeometry.setAttribute(

        "position",

        geometry.attributes.position

    );




    const pointsMaterial =
        new THREE.PointsMaterial({

            color: 0xff0000,

            size: 0.15

        });





    points =
        new THREE.Points(

            verticesGeometry,

            pointsMaterial

        );



    mesh.add(points);


}





document
    .querySelector("#verticesBtn")
    .addEventListener(
        "click",
        () => {


            showVertices();


        }
    );







// ==============================
// MOSTRAR ARISTAS
// ==============================


function showEdges() {


    if (edges) {


        mesh.remove(edges);


        edges = null;


        return;


    }





    edges =
        new THREE.LineSegments(

            new THREE.EdgesGeometry(
                mesh.geometry
            ),


            new THREE.LineBasicMaterial({

                color: 0x000000

            })

        );




    mesh.add(edges);


}






document
    .querySelector("#edgesBtn")
    .addEventListener(
        "click",
        () => {


            showEdges();


        }
    );








// ==============================
// DIMENSIONES
// ==============================


function clearDimensions() {


    dimensions.forEach(
        item => {


            scene.remove(item);


        }
    );



    dimensions = [];


}







function createLine(
    start,
    end,
    color
) {



    const geometry =
        new THREE.BufferGeometry();



    geometry.setFromPoints([

        start,

        end

    ]);




    const material =
        new THREE.LineBasicMaterial({

            color: color

        });




    const line =
        new THREE.Line(

            geometry,

            material

        );



    scene.add(line);



    dimensions.push(line);


}







function showDimensions(
    type,
    size
) {


    clearDimensions();



    if (type === "cube") {



        createLine(

            new THREE.Vector3(

                -size / 2,

                -1.2,

                size / 2

            ),


            new THREE.Vector3(

                size / 2,

                -1.2,

                size / 2

            ),


            0xff0000


        );





        createLine(

            new THREE.Vector3(

                size / 2 + 0.2,

                0,

                size / 2

            ),



            new THREE.Vector3(

                size / 2 + 0.2,

                size,

                size / 2

            ),



            0x00ff00


        );


    }


}








// ==============================
// EXPLOSIÓN SIMPLE
// ==============================



function explodeFigure() {


    if (!mesh)
        return;




    exploded = !exploded;




    if (exploded) {



        mesh.position.x += 1.5;


        mesh.position.y += 1;


        mesh.rotation.y += Math.PI / 6;



    }

    else {


        mesh.position.copy(
            originalPosition
        );


        mesh.rotation.set(
            0,
            0,
            0
        );


    }


}






document
    .querySelector("#explodeBtn")
    .addEventListener(
        "click",
        () => {


            explodeFigure();


        }
    );
